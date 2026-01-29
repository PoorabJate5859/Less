/**
 * Sales Service
 * Handles sales billing transactions.
 * 
 * CRITICAL: All sales are BARCODE-DRIVEN.
 * Stock is deducted via StockLedger on sale.
 * Original invoices are NEVER modified or deleted.
 */

const mongoose = require('mongoose');
const Invoice = require('../models/invoice.model');
const InvoiceItem = require('../models/invoiceItem.model');
const StockService = require('./stock.service');
const BarcodeService = require('./barcode.service');
const InvoiceNumberService = require('./invoiceNumber.service');
const ActivityLog = require('../models/activityLog.model');

class SalesService {
    /**
     * Create a new sales invoice.
     * @param {Object} params - Invoice parameters
     * @returns {Promise<Object>} Created invoice with items
     */
    static async createInvoice({
        warehouseId,
        customerId = null,
        customerName = null,
        customerPhone = null,
        items, // Array of { barcodeId, quantity, unitPrice, discountPercent }
        discountAmount = 0,
        taxAmount = 0,
        paymentMethod = 'CASH',
        paymentStatus = 'PAID',
        notes = null,
        userId
    }) {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            // Generate invoice number
            const invoiceNumber = await InvoiceNumberService.generateSalesInvoiceNumber(Invoice);

            // Validate and prepare items
            let subtotal = 0;
            const preparedItems = [];

            for (const item of items) {
                // Lookup barcode to get full details
                const barcodeDetails = await BarcodeService.lookupBarcode(item.barcodeValue || null);

                // If barcodeValue not provided, use barcodeId
                let barcodeId = item.barcodeId;
                let itemId, colorId, itemName, colorName;

                if (barcodeDetails) {
                    barcodeId = barcodeDetails.barcodeId;
                    itemId = barcodeDetails.itemId;
                    colorId = barcodeDetails.colorId;
                    itemName = barcodeDetails.itemName;
                    colorName = barcodeDetails.colorName;
                } else if (item.barcodeId) {
                    // Manual override - fetch details
                    const barcode = await require('../models/barcode.model').findById(item.barcodeId)
                        .populate({
                            path: 'colorId',
                            populate: { path: 'itemId' }
                        });

                    if (!barcode) {
                        throw new Error(`Invalid barcode: ${item.barcodeId}`);
                    }

                    itemId = barcode.colorId.itemId._id;
                    colorId = barcode.colorId._id;
                    itemName = barcode.colorId.itemId.itemName;
                    colorName = barcode.colorId.colorName;
                } else {
                    throw new Error('Barcode is required for each item');
                }

                // Check stock availability
                const currentStock = await StockService.getCurrentStock(barcodeId, warehouseId);
                if (currentStock < item.quantity) {
                    throw new Error(`Insufficient stock for ${itemName} - ${colorName}. Available: ${currentStock}`);
                }

                // Calculate line total
                const discount = item.discountPercent || 0;
                const lineTotal = (item.quantity * item.unitPrice) * (1 - discount / 100);
                subtotal += lineTotal;

                preparedItems.push({
                    barcodeId,
                    itemId,
                    colorId,
                    itemName,
                    colorName,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    discountPercent: discount,
                    lineTotal,
                    returnedQuantity: 0
                });
            }

            // Calculate grand total
            const grandTotal = subtotal - discountAmount + taxAmount;

            // Create invoice
            const invoice = new Invoice({
                invoiceNumber,
                invoiceDate: new Date(),
                warehouseId,
                customerId,
                customerName,
                customerPhone,
                subtotal,
                discountAmount,
                taxAmount,
                grandTotal,
                paymentMethod,
                paymentStatus,
                status: 'ACTIVE',
                returnStatus: 'NONE',
                notes,
                createdBy: userId
            });

            await invoice.save({ session });

            // Create invoice items and deduct stock
            for (const item of preparedItems) {
                const invoiceItem = new InvoiceItem({
                    invoiceId: invoice._id,
                    ...item
                });
                await invoiceItem.save({ session });

                // Deduct stock via ledger
                await StockService.recordSale({
                    barcodeId: item.barcodeId,
                    warehouseId,
                    quantity: item.quantity,
                    invoiceId: invoice._id,
                    userId
                });
            }

            // Log activity
            await new ActivityLog({
                userId,
                action: 'CREATE_INVOICE',
                entityType: 'Invoice',
                entityId: invoice._id,
                newValue: { invoiceNumber, grandTotal, itemCount: items.length }
            }).save({ session });

            await session.commitTransaction();

            return {
                invoice,
                items: preparedItems
            };
        } catch (error) {
            await session.abortTransaction();
            throw error;
        } finally {
            session.endSession();
        }
    }

    /**
     * Get invoice by ID with items.
     * @param {ObjectId} invoiceId - Invoice ID
     * @returns {Promise<Object>} Invoice with items
     */
    static async getInvoiceById(invoiceId) {
        const invoice = await Invoice.findById(invoiceId)
            .populate('warehouseId', 'warehouseName')
            .populate('customerId', 'customerName phone')
            .populate('createdBy', 'fullName');

        if (!invoice) {
            return null;
        }

        const items = await InvoiceItem.find({ invoiceId })
            .populate('itemId', 'itemCode itemName')
            .populate('colorId', 'colorName colorCode');

        return { invoice, items };
    }

    /**
     * Get invoices list with filters.
     * @param {Object} filters - Filter options
     * @param {Object} options - Pagination options
     * @returns {Promise<Object>} Invoices and count
     */
    static async getInvoices(filters = {}, options = {}) {
        const { warehouseId, customerId, status, startDate, endDate } = filters;
        const { limit = 20, skip = 0, sort = { createdAt: -1 } } = options;

        const query = {};

        if (warehouseId) query.warehouseId = warehouseId;
        if (customerId) query.customerId = customerId;
        if (status) query.status = status;
        if (startDate || endDate) {
            query.invoiceDate = {};
            if (startDate) query.invoiceDate.$gte = new Date(startDate);
            if (endDate) query.invoiceDate.$lte = new Date(endDate);
        }

        const invoices = await Invoice.find(query)
            .sort(sort)
            .skip(skip)
            .limit(limit)
            .populate('warehouseId', 'warehouseName')
            .populate('createdBy', 'fullName');

        const total = await Invoice.countDocuments(query);

        return { invoices, total };
    }

    /**
     * Get returnable items for an invoice.
     * Items that can still be returned (qty - already returned).
     * @param {ObjectId} invoiceId - Invoice ID
     * @returns {Promise<Array>} Returnable items
     */
    static async getReturnableItems(invoiceId) {
        const items = await InvoiceItem.find({ invoiceId })
            .populate('itemId', 'itemCode itemName')
            .populate('colorId', 'colorName colorCode')
            .populate('barcodeId', 'barcodeValue');

        return items
            .filter(item => item.quantity > item.returnedQuantity)
            .map(item => ({
                invoiceItemId: item._id,
                barcodeId: item.barcodeId._id,
                barcodeValue: item.barcodeId.barcodeValue,
                itemId: item.itemId._id,
                itemName: item.itemId.itemName,
                colorId: item.colorId._id,
                colorName: item.colorId.colorName,
                soldQuantity: item.quantity,
                returnedQuantity: item.returnedQuantity,
                maxReturnable: item.quantity - item.returnedQuantity,
                unitPrice: item.unitPrice
            }));
    }
}

module.exports = SalesService;
