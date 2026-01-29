/**
 * Purchase Service
 * Handles purchase billing transactions.
 * 
 * CRITICAL: All purchases are BARCODE-DRIVEN.
 * Stock is added via StockLedger on purchase.
 * Original purchase bills are NEVER modified or deleted.
 */

const mongoose = require('mongoose');
const PurchaseBill = require('../models/purchaseBill.model');
const PurchaseBillItem = require('../models/purchaseBillItem.model');
const StockService = require('./stock.service');
const InvoiceNumberService = require('./invoiceNumber.service');
const ActivityLog = require('../models/activityLog.model');

class PurchaseService {
    /**
     * Create a new purchase bill.
     * @param {Object} params - Purchase bill parameters
     * @returns {Promise<Object>} Created purchase bill with items
     */
    static async createPurchaseBill({
        warehouseId,
        supplierId = null,
        supplierName = null,
        supplierInvoiceNumber = null,
        items, // Array of { barcodeId, quantity, unitCost }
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
            // Generate purchase number
            const purchaseNumber = await InvoiceNumberService.generatePurchaseNumber(PurchaseBill);

            // Prepare items
            let subtotal = 0;
            const preparedItems = [];

            for (const item of items) {
                // Validate barcode
                const barcode = await require('../models/barcode.model').findById(item.barcodeId)
                    .populate({
                        path: 'colorId',
                        populate: { path: 'itemId' }
                    });

                if (!barcode) {
                    throw new Error(`Invalid barcode: ${item.barcodeId}`);
                }

                const lineTotal = item.quantity * item.unitCost;
                subtotal += lineTotal;

                preparedItems.push({
                    barcodeId: item.barcodeId,
                    itemId: barcode.colorId.itemId._id,
                    colorId: barcode.colorId._id,
                    itemName: barcode.colorId.itemId.itemName,
                    colorName: barcode.colorId.colorName,
                    quantity: item.quantity,
                    unitCost: item.unitCost,
                    lineTotal,
                    returnedQuantity: 0
                });
            }

            // Calculate grand total
            const grandTotal = subtotal - discountAmount + taxAmount;

            // Create purchase bill
            const purchaseBill = new PurchaseBill({
                purchaseNumber,
                purchaseDate: new Date(),
                warehouseId,
                supplierId,
                supplierName,
                supplierInvoiceNumber,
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

            await purchaseBill.save({ session });

            // Create items and add stock
            for (const item of preparedItems) {
                const purchaseBillItem = new PurchaseBillItem({
                    purchaseBillId: purchaseBill._id,
                    ...item
                });
                await purchaseBillItem.save({ session });

                // Add stock via ledger
                await StockService.recordPurchase({
                    barcodeId: item.barcodeId,
                    warehouseId,
                    quantity: item.quantity,
                    purchaseBillId: purchaseBill._id,
                    userId
                });
            }

            // Log activity
            await new ActivityLog({
                userId,
                action: 'CREATE_PURCHASE',
                entityType: 'PurchaseBill',
                entityId: purchaseBill._id,
                newValue: { purchaseNumber, grandTotal, itemCount: items.length }
            }).save({ session });

            await session.commitTransaction();

            return {
                purchaseBill,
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
     * Get purchase bill by ID with items.
     * @param {ObjectId} purchaseBillId - Purchase bill ID
     * @returns {Promise<Object>} Purchase bill with items
     */
    static async getPurchaseBillById(purchaseBillId) {
        const purchaseBill = await PurchaseBill.findById(purchaseBillId)
            .populate('warehouseId', 'warehouseName')
            .populate('supplierId', 'supplierName phone')
            .populate('createdBy', 'fullName');

        if (!purchaseBill) {
            return null;
        }

        const items = await PurchaseBillItem.find({ purchaseBillId })
            .populate('itemId', 'itemCode itemName')
            .populate('colorId', 'colorName colorCode');

        return { purchaseBill, items };
    }

    /**
     * Get purchase bills list with filters.
     * @param {Object} filters - Filter options
     * @param {Object} options - Pagination options
     * @returns {Promise<Object>} Purchase bills and count
     */
    static async getPurchaseBills(filters = {}, options = {}) {
        const { warehouseId, supplierId, status, startDate, endDate } = filters;
        const { limit = 20, skip = 0, sort = { createdAt: -1 } } = options;

        const query = {};

        if (warehouseId) query.warehouseId = warehouseId;
        if (supplierId) query.supplierId = supplierId;
        if (status) query.status = status;
        if (startDate || endDate) {
            query.purchaseDate = {};
            if (startDate) query.purchaseDate.$gte = new Date(startDate);
            if (endDate) query.purchaseDate.$lte = new Date(endDate);
        }

        const purchaseBills = await PurchaseBill.find(query)
            .sort(sort)
            .skip(skip)
            .limit(limit)
            .populate('warehouseId', 'warehouseName')
            .populate('supplierId', 'supplierName')
            .populate('createdBy', 'fullName');

        const total = await PurchaseBill.countDocuments(query);

        return { purchaseBills, total };
    }

    /**
     * Get returnable items for a purchase bill.
     * @param {ObjectId} purchaseBillId - Purchase bill ID
     * @returns {Promise<Array>} Returnable items
     */
    static async getReturnableItems(purchaseBillId) {
        const items = await PurchaseBillItem.find({ purchaseBillId })
            .populate('itemId', 'itemCode itemName')
            .populate('colorId', 'colorName colorCode')
            .populate('barcodeId', 'barcodeValue');

        return items
            .filter(item => item.quantity > item.returnedQuantity)
            .map(item => ({
                purchaseBillItemId: item._id,
                barcodeId: item.barcodeId._id,
                barcodeValue: item.barcodeId.barcodeValue,
                itemId: item.itemId._id,
                itemName: item.itemId.itemName,
                colorId: item.colorId._id,
                colorName: item.colorId.colorName,
                purchasedQuantity: item.quantity,
                returnedQuantity: item.returnedQuantity,
                maxReturnable: item.quantity - item.returnedQuantity,
                unitCost: item.unitCost
            }));
    }
}

module.exports = PurchaseService;
