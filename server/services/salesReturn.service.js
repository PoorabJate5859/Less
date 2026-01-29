/**
 * Sales Return Service
 * Handles sales return transactions.
 * 
 * CRITICAL RETURN RULES:
 * - Original invoices are NEVER modified or deleted
 * - Returns ALWAYS create new ledger entries
 * - Stock update on return is OPTIONAL (explicit user confirmation)
 * - All stock updates are barcode-based & color-wise
 */

const mongoose = require('mongoose');
const SalesReturn = require('../models/salesReturn.model');
const SalesReturnItem = require('../models/salesReturnItem.model');
const Invoice = require('../models/invoice.model');
const InvoiceItem = require('../models/invoiceItem.model');
const StockService = require('./stock.service');
const InvoiceNumberService = require('./invoiceNumber.service');
const ActivityLog = require('../models/activityLog.model');

class SalesReturnService {
    /**
     * Create a sales return.
     * @param {Object} params - Sales return parameters
     * @returns {Promise<Object>} Created sales return
     */
    static async createSalesReturn({
        originalInvoiceId,
        customerId = null,
        warehouseId,
        items, // Array of { barcodeId, returnQty, returnPrice }
        updateStock, // User's choice: true = adjust stock, false = financial only
        remarks = null,
        userId
    }) {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            // Validate original invoice
            const originalInvoice = await Invoice.findById(originalInvoiceId);
            if (!originalInvoice) {
                throw new Error('Original invoice not found');
            }

            if (originalInvoice.returnStatus === 'FULLY_RETURNED') {
                throw new Error('Invoice is already fully returned');
            }

            // Generate return number
            const salesReturnNumber = await InvoiceNumberService.generateSalesReturnNumber(SalesReturn);

            // Validate and prepare items
            let totalReturnAmount = 0;
            const preparedItems = [];

            for (const item of items) {
                // Find original invoice item
                const invoiceItem = await InvoiceItem.findOne({
                    invoiceId: originalInvoiceId,
                    barcodeId: item.barcodeId
                }).populate({
                    path: 'barcodeId',
                    populate: {
                        path: 'colorId',
                        populate: { path: 'itemId' }
                    }
                });

                if (!invoiceItem) {
                    throw new Error(`Item with barcode ${item.barcodeId} not found in original invoice`);
                }

                // Validate return quantity
                const maxReturnable = invoiceItem.quantity - invoiceItem.returnedQuantity;
                if (item.returnQty > maxReturnable) {
                    throw new Error(
                        `Return qty (${item.returnQty}) exceeds max returnable (${maxReturnable}) for ${invoiceItem.itemName}`
                    );
                }

                const lineTotal = item.returnQty * item.returnPrice;
                totalReturnAmount += lineTotal;

                preparedItems.push({
                    barcodeId: item.barcodeId,
                    itemId: invoiceItem.itemId,
                    colorId: invoiceItem.colorId,
                    itemName: invoiceItem.itemName,
                    colorName: invoiceItem.colorName,
                    returnQty: item.returnQty,
                    returnPrice: item.returnPrice,
                    lineTotal,
                    invoiceItemId: invoiceItem._id
                });
            }

            // Create sales return
            const salesReturn = new SalesReturn({
                salesReturnNumber,
                salesReturnDate: new Date(),
                originalInvoiceId,
                customerId: customerId || originalInvoice.customerId,
                warehouseId: warehouseId || originalInvoice.warehouseId,
                totalReturnAmount,
                stockUpdated: updateStock,
                remarks,
                status: 'COMPLETED',
                createdBy: userId
            });

            await salesReturn.save({ session });

            // Create return items and update stock if requested
            for (const item of preparedItems) {
                const returnItem = new SalesReturnItem({
                    salesReturnId: salesReturn._id,
                    barcodeId: item.barcodeId,
                    itemId: item.itemId,
                    colorId: item.colorId,
                    itemName: item.itemName,
                    colorName: item.colorName,
                    returnQty: item.returnQty,
                    returnPrice: item.returnPrice,
                    lineTotal: item.lineTotal
                });
                await returnItem.save({ session });

                // Update stock if user chose to
                if (updateStock) {
                    await StockService.recordSalesReturn({
                        barcodeId: item.barcodeId,
                        warehouseId: salesReturn.warehouseId,
                        quantity: item.returnQty,
                        salesReturnId: salesReturn._id,
                        userId
                    });
                }

                // Update returned quantity on original invoice item
                await InvoiceItem.findByIdAndUpdate(
                    item.invoiceItemId,
                    { $inc: { returnedQuantity: item.returnQty } },
                    { session }
                );
            }

            // Update invoice return status
            await this.updateInvoiceReturnStatus(originalInvoiceId, session);

            // Log activity
            await new ActivityLog({
                userId,
                action: 'CREATE_SALES_RETURN',
                entityType: 'SalesReturn',
                entityId: salesReturn._id,
                newValue: {
                    salesReturnNumber,
                    originalInvoiceId,
                    totalReturnAmount,
                    stockUpdated: updateStock,
                    itemCount: items.length
                }
            }).save({ session });

            await session.commitTransaction();

            return { salesReturn, items: preparedItems };
        } catch (error) {
            await session.abortTransaction();
            throw error;
        } finally {
            session.endSession();
        }
    }

    /**
     * Update invoice return status based on returned quantities.
     * @param {ObjectId} invoiceId - Invoice ID
     * @param {Object} session - Mongoose session
     */
    static async updateInvoiceReturnStatus(invoiceId, session) {
        const items = await InvoiceItem.find({ invoiceId });

        let totalQty = 0;
        let totalReturned = 0;

        for (const item of items) {
            totalQty += item.quantity;
            totalReturned += item.returnedQuantity;
        }

        let returnStatus = 'NONE';
        if (totalReturned > 0 && totalReturned < totalQty) {
            returnStatus = 'PARTIALLY_RETURNED';
        } else if (totalReturned >= totalQty) {
            returnStatus = 'FULLY_RETURNED';
        }

        await Invoice.findByIdAndUpdate(
            invoiceId,
            { returnStatus },
            { session }
        );
    }

    /**
     * Get sales return by ID.
     * @param {ObjectId} salesReturnId - Sales return ID
     * @returns {Promise<Object>} Sales return with items
     */
    static async getSalesReturnById(salesReturnId) {
        const salesReturn = await SalesReturn.findById(salesReturnId)
            .populate('originalInvoiceId', 'invoiceNumber invoiceDate')
            .populate('customerId', 'customerName phone')
            .populate('warehouseId', 'warehouseName')
            .populate('createdBy', 'fullName');

        if (!salesReturn) {
            return null;
        }

        const items = await SalesReturnItem.find({ salesReturnId })
            .populate('itemId', 'itemCode itemName')
            .populate('colorId', 'colorName');

        return { salesReturn, items };
    }

    /**
     * Get sales returns list with filters.
     * @param {Object} filters - Filter options
     * @param {Object} options - Pagination options
     * @returns {Promise<Object>} Sales returns and count
     */
    static async getSalesReturns(filters = {}, options = {}) {
        const { warehouseId, customerId, startDate, endDate } = filters;
        const { limit = 20, skip = 0, sort = { createdAt: -1 } } = options;

        const query = { status: 'COMPLETED' };

        if (warehouseId) query.warehouseId = warehouseId;
        if (customerId) query.customerId = customerId;
        if (startDate || endDate) {
            query.salesReturnDate = {};
            if (startDate) query.salesReturnDate.$gte = new Date(startDate);
            if (endDate) query.salesReturnDate.$lte = new Date(endDate);
        }

        const salesReturns = await SalesReturn.find(query)
            .sort(sort)
            .skip(skip)
            .limit(limit)
            .populate('originalInvoiceId', 'invoiceNumber')
            .populate('warehouseId', 'warehouseName')
            .populate('createdBy', 'fullName');

        const total = await SalesReturn.countDocuments(query);

        return { salesReturns, total };
    }
}

module.exports = SalesReturnService;
