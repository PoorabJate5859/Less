/**
 * Purchase Return Service
 * Handles purchase return transactions.
 * 
 * CRITICAL RETURN RULES:
 * - Original purchase bills are NEVER modified or deleted
 * - Returns ALWAYS create new ledger entries
 * - Stock update on return is OPTIONAL (explicit user confirmation)
 * - All stock updates are barcode-based & color-wise
 */

const mongoose = require('mongoose');
const PurchaseReturn = require('../models/purchaseReturn.model');
const PurchaseReturnItem = require('../models/purchaseReturnItem.model');
const PurchaseBill = require('../models/purchaseBill.model');
const PurchaseBillItem = require('../models/purchaseBillItem.model');
const StockService = require('./stock.service');
const InvoiceNumberService = require('./invoiceNumber.service');
const ActivityLog = require('../models/activityLog.model');

class PurchaseReturnService {
    /**
     * Create a purchase return.
     * @param {Object} params - Purchase return parameters
     * @returns {Promise<Object>} Created purchase return
     */
    static async createPurchaseReturn({
        originalPurchaseId,
        supplierId = null,
        warehouseId,
        items, // Array of { barcodeId, returnQty, returnPrice }
        updateStock, // User's choice: true = adjust stock, false = financial only
        remarks = null,
        userId
    }) {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            // Validate original purchase
            const originalPurchase = await PurchaseBill.findById(originalPurchaseId);
            if (!originalPurchase) {
                throw new Error('Original purchase bill not found');
            }

            if (originalPurchase.returnStatus === 'FULLY_RETURNED') {
                throw new Error('Purchase bill is already fully returned');
            }

            // Generate return number
            const purchaseReturnNumber = await InvoiceNumberService.generatePurchaseReturnNumber(PurchaseReturn);

            // Validate and prepare items
            let totalReturnAmount = 0;
            const preparedItems = [];

            for (const item of items) {
                // Find original purchase item
                const purchaseItem = await PurchaseBillItem.findOne({
                    purchaseBillId: originalPurchaseId,
                    barcodeId: item.barcodeId
                }).populate({
                    path: 'barcodeId',
                    populate: {
                        path: 'colorId',
                        populate: { path: 'itemId' }
                    }
                });

                if (!purchaseItem) {
                    throw new Error(`Item with barcode ${item.barcodeId} not found in original purchase`);
                }

                // Validate return quantity
                const maxReturnable = purchaseItem.quantity - purchaseItem.returnedQuantity;
                if (item.returnQty > maxReturnable) {
                    throw new Error(
                        `Return qty (${item.returnQty}) exceeds max returnable (${maxReturnable}) for ${purchaseItem.itemName}`
                    );
                }

                const lineTotal = item.returnQty * item.returnPrice;
                totalReturnAmount += lineTotal;

                preparedItems.push({
                    barcodeId: item.barcodeId,
                    itemId: purchaseItem.itemId,
                    colorId: purchaseItem.colorId,
                    itemName: purchaseItem.itemName,
                    colorName: purchaseItem.colorName,
                    returnQty: item.returnQty,
                    returnPrice: item.returnPrice,
                    lineTotal,
                    purchaseItemId: purchaseItem._id
                });
            }

            // Create purchase return
            const purchaseReturn = new PurchaseReturn({
                purchaseReturnNumber,
                purchaseReturnDate: new Date(),
                originalPurchaseId,
                supplierId: supplierId || originalPurchase.supplierId,
                warehouseId: warehouseId || originalPurchase.warehouseId,
                totalReturnAmount,
                stockUpdated: updateStock,
                remarks,
                status: 'COMPLETED',
                createdBy: userId
            });

            await purchaseReturn.save({ session });

            // Create return items and update stock if requested
            for (const item of preparedItems) {
                const returnItem = new PurchaseReturnItem({
                    purchaseReturnId: purchaseReturn._id,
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

                // Update stock if user chose to (stock goes OUT for purchase return)
                if (updateStock) {
                    await StockService.recordPurchaseReturn({
                        barcodeId: item.barcodeId,
                        warehouseId: purchaseReturn.warehouseId,
                        quantity: item.returnQty,
                        purchaseReturnId: purchaseReturn._id,
                        userId
                    });
                }

                // Update returned quantity on original purchase item
                await PurchaseBillItem.findByIdAndUpdate(
                    item.purchaseItemId,
                    { $inc: { returnedQuantity: item.returnQty } },
                    { session }
                );
            }

            // Update purchase bill return status
            await this.updatePurchaseReturnStatus(originalPurchaseId, session);

            // Log activity
            await new ActivityLog({
                userId,
                action: 'CREATE_PURCHASE_RETURN',
                entityType: 'PurchaseReturn',
                entityId: purchaseReturn._id,
                newValue: {
                    purchaseReturnNumber,
                    originalPurchaseId,
                    totalReturnAmount,
                    stockUpdated: updateStock,
                    itemCount: items.length
                }
            }).save({ session });

            await session.commitTransaction();

            return { purchaseReturn, items: preparedItems };
        } catch (error) {
            await session.abortTransaction();
            throw error;
        } finally {
            session.endSession();
        }
    }

    /**
     * Update purchase bill return status.
     * @param {ObjectId} purchaseBillId - Purchase bill ID
     * @param {Object} session - Mongoose session
     */
    static async updatePurchaseReturnStatus(purchaseBillId, session) {
        const items = await PurchaseBillItem.find({ purchaseBillId });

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

        await PurchaseBill.findByIdAndUpdate(
            purchaseBillId,
            { returnStatus },
            { session }
        );
    }

    /**
     * Get purchase return by ID.
     * @param {ObjectId} purchaseReturnId - Purchase return ID
     * @returns {Promise<Object>} Purchase return with items
     */
    static async getPurchaseReturnById(purchaseReturnId) {
        const purchaseReturn = await PurchaseReturn.findById(purchaseReturnId)
            .populate('originalPurchaseId', 'purchaseNumber purchaseDate')
            .populate('supplierId', 'supplierName phone')
            .populate('warehouseId', 'warehouseName')
            .populate('createdBy', 'fullName');

        if (!purchaseReturn) {
            return null;
        }

        const items = await PurchaseReturnItem.find({ purchaseReturnId })
            .populate('itemId', 'itemCode itemName')
            .populate('colorId', 'colorName');

        return { purchaseReturn, items };
    }

    /**
     * Get purchase returns list with filters.
     * @param {Object} filters - Filter options
     * @param {Object} options - Pagination options
     * @returns {Promise<Object>} Purchase returns and count
     */
    static async getPurchaseReturns(filters = {}, options = {}) {
        const { warehouseId, supplierId, startDate, endDate } = filters;
        const { limit = 20, skip = 0, sort = { createdAt: -1 } } = options;

        const query = { status: 'COMPLETED' };

        if (warehouseId) query.warehouseId = warehouseId;
        if (supplierId) query.supplierId = supplierId;
        if (startDate || endDate) {
            query.purchaseReturnDate = {};
            if (startDate) query.purchaseReturnDate.$gte = new Date(startDate);
            if (endDate) query.purchaseReturnDate.$lte = new Date(endDate);
        }

        const purchaseReturns = await PurchaseReturn.find(query)
            .sort(sort)
            .skip(skip)
            .limit(limit)
            .populate('originalPurchaseId', 'purchaseNumber')
            .populate('warehouseId', 'warehouseName')
            .populate('createdBy', 'fullName');

        const total = await PurchaseReturn.countDocuments(query);

        return { purchaseReturns, total };
    }
}

module.exports = PurchaseReturnService;
