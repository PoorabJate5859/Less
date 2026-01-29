/**
 * Stock Service
 * Handles all stock operations through the StockLedger.
 * 
 * CRITICAL: StockLedger is the SINGLE SOURCE OF TRUTH for inventory.
 * All stock operations are BARCODE-DRIVEN (color-level).
 * Stock is tracked COLOR-WISE only.
 */

const mongoose = require('mongoose');
const StockLedger = require('../models/stockLedger.model');
const Barcode = require('../models/barcode.model');
const appConfig = require('../config/app.config');

class StockService {
    /**
     * Get current stock for a barcode at a warehouse.
     * @param {ObjectId} barcodeId - The barcode's ObjectId
     * @param {ObjectId} warehouseId - The warehouse's ObjectId
     * @returns {Promise<number>} Current stock quantity
     */
    static async getCurrentStock(barcodeId, warehouseId) {
        // Get the last ledger entry to get running balance
        const lastEntry = await StockLedger.findOne({
            barcodeId,
            warehouseId
        }).sort({ createdAt: -1 });

        return lastEntry ? lastEntry.runningBalance : 0;
    }

    /**
     * Get stock for all warehouses for a barcode.
     * @param {ObjectId} barcodeId - The barcode's ObjectId
     * @returns {Promise<Array>} Array of {warehouseId, stock}
     */
    static async getStockAllWarehouses(barcodeId) {
        const pipeline = [
            { $match: { barcodeId: new mongoose.Types.ObjectId(barcodeId) } },
            { $sort: { warehouseId: 1, createdAt: -1 } },
            {
                $group: {
                    _id: '$warehouseId',
                    runningBalance: { $first: '$runningBalance' }
                }
            },
            {
                $lookup: {
                    from: 'warehouses',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'warehouse'
                }
            },
            { $unwind: '$warehouse' },
            {
                $project: {
                    warehouseId: '$_id',
                    warehouseName: '$warehouse.warehouseName',
                    stock: '$runningBalance'
                }
            }
        ];

        return await StockLedger.aggregate(pipeline);
    }

    /**
     * Create a stock ledger entry.
     * This is the core method - all stock changes MUST go through here.
     * @param {Object} params - Stock entry parameters
     * @returns {Promise<StockLedger>} Created ledger entry
     */
    static async createLedgerEntry({
        barcodeId,
        warehouseId,
        transactionType,
        quantity,
        referenceType,
        referenceId = null,
        referenceReturnId = null,
        notes = null,
        userId
    }) {
        // Validate barcode exists
        const barcode = await Barcode.findById(barcodeId);
        if (!barcode) {
            throw new Error('Invalid barcode ID');
        }

        // Get current balance
        const currentBalance = await this.getCurrentStock(barcodeId, warehouseId);
        const newBalance = currentBalance + quantity;

        // Validate no negative stock (unless explicitly allowed)
        if (newBalance < 0) {
            throw new Error(`Insufficient stock. Current: ${currentBalance}, Attempted: ${quantity}`);
        }

        // Create ledger entry
        const ledgerEntry = new StockLedger({
            barcodeId,
            warehouseId,
            transactionType,
            quantity,
            runningBalance: newBalance,
            referenceType,
            referenceId,
            referenceReturnId,
            notes,
            createdBy: userId
        });

        return await ledgerEntry.save();
    }

    /**
     * Stock IN - Add stock (manual or purchase).
     * @param {Object} params - Stock in parameters
     * @returns {Promise<StockLedger>} Created ledger entry
     */
    static async stockIn({ barcodeId, warehouseId, quantity, notes, userId, referenceType = 'MANUAL', referenceId = null }) {
        if (quantity <= 0) {
            throw new Error('Stock IN quantity must be positive');
        }

        return await this.createLedgerEntry({
            barcodeId,
            warehouseId,
            transactionType: appConfig.stockTransactionTypes.IN,
            quantity: Math.abs(quantity),  // Ensure positive
            referenceType,
            referenceId,
            notes,
            userId
        });
    }

    /**
     * Stock OUT - Remove stock (manual).
     * @param {Object} params - Stock out parameters
     * @returns {Promise<StockLedger>} Created ledger entry
     */
    static async stockOut({ barcodeId, warehouseId, quantity, notes, userId, referenceType = 'MANUAL', referenceId = null }) {
        if (quantity <= 0) {
            throw new Error('Stock OUT quantity must be positive');
        }

        return await this.createLedgerEntry({
            barcodeId,
            warehouseId,
            transactionType: appConfig.stockTransactionTypes.OUT,
            quantity: -Math.abs(quantity),  // Ensure negative
            referenceType,
            referenceId,
            notes,
            userId
        });
    }

    /**
     * Record sale transaction (stock out).
     * @param {Object} params - Sale parameters
     * @returns {Promise<StockLedger>} Created ledger entry
     */
    static async recordSale({ barcodeId, warehouseId, quantity, invoiceId, userId }) {
        return await this.createLedgerEntry({
            barcodeId,
            warehouseId,
            transactionType: appConfig.stockTransactionTypes.SALE,
            quantity: -Math.abs(quantity),
            referenceType: appConfig.referenceTypes.INVOICE,
            referenceId: invoiceId,
            userId
        });
    }

    /**
     * Record purchase transaction (stock in).
     * @param {Object} params - Purchase parameters
     * @returns {Promise<StockLedger>} Created ledger entry
     */
    static async recordPurchase({ barcodeId, warehouseId, quantity, purchaseBillId, userId }) {
        return await this.createLedgerEntry({
            barcodeId,
            warehouseId,
            transactionType: appConfig.stockTransactionTypes.PURCHASE,
            quantity: Math.abs(quantity),
            referenceType: appConfig.referenceTypes.PURCHASE,
            referenceId: purchaseBillId,
            userId
        });
    }

    /**
     * Record sales return (stock in - optional).
     * @param {Object} params - Sales return parameters
     * @returns {Promise<StockLedger>} Created ledger entry
     */
    static async recordSalesReturn({ barcodeId, warehouseId, quantity, salesReturnId, userId }) {
        return await this.createLedgerEntry({
            barcodeId,
            warehouseId,
            transactionType: appConfig.stockTransactionTypes.SALES_RETURN,
            quantity: Math.abs(quantity),  // Stock comes IN
            referenceType: appConfig.referenceTypes.RETURN,
            referenceReturnId: salesReturnId,
            userId
        });
    }

    /**
     * Record purchase return (stock out - optional).
     * @param {Object} params - Purchase return parameters
     * @returns {Promise<StockLedger>} Created ledger entry
     */
    static async recordPurchaseReturn({ barcodeId, warehouseId, quantity, purchaseReturnId, userId }) {
        return await this.createLedgerEntry({
            barcodeId,
            warehouseId,
            transactionType: appConfig.stockTransactionTypes.PURCHASE_RETURN,
            quantity: -Math.abs(quantity),  // Stock goes OUT
            referenceType: appConfig.referenceTypes.RETURN,
            referenceReturnId: purchaseReturnId,
            userId
        });
    }

    /**
     * Stock adjustment (correction).
     * @param {Object} params - Adjustment parameters
     * @returns {Promise<StockLedger>} Created ledger entry
     */
    static async stockAdjustment({ barcodeId, warehouseId, newQuantity, reason, userId }) {
        const currentStock = await this.getCurrentStock(barcodeId, warehouseId);
        const difference = newQuantity - currentStock;

        if (difference === 0) {
            throw new Error('No adjustment needed - quantity unchanged');
        }

        return await this.createLedgerEntry({
            barcodeId,
            warehouseId,
            transactionType: appConfig.stockTransactionTypes.ADJUSTMENT,
            quantity: difference,
            referenceType: appConfig.referenceTypes.MANUAL,
            notes: `Adjustment: ${reason}. Previous: ${currentStock}, New: ${newQuantity}`,
            userId
        });
    }

    /**
     * Transfer stock between warehouses.
     * Creates paired entries (OUT from source, IN to destination).
     * @param {Object} params - Transfer parameters
     * @returns {Promise<Object>} Both ledger entries
     */
    static async transferStock({ barcodeId, fromWarehouseId, toWarehouseId, quantity, notes, userId }) {
        if (quantity <= 0) {
            throw new Error('Transfer quantity must be positive');
        }

        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            // Create OUT entry from source
            const outEntry = await this.createLedgerEntry({
                barcodeId,
                warehouseId: fromWarehouseId,
                transactionType: appConfig.stockTransactionTypes.TRANSFER_OUT,
                quantity: -Math.abs(quantity),
                referenceType: appConfig.referenceTypes.TRANSFER,
                notes: `Transfer to warehouse: ${notes}`,
                userId
            });

            // Create IN entry to destination
            const inEntry = await this.createLedgerEntry({
                barcodeId,
                warehouseId: toWarehouseId,
                transactionType: appConfig.stockTransactionTypes.TRANSFER_IN,
                quantity: Math.abs(quantity),
                referenceType: appConfig.referenceTypes.TRANSFER,
                referenceId: outEntry._id,  // Link to out entry
                notes: `Transfer from warehouse: ${notes}`,
                userId
            });

            await session.commitTransaction();

            return { outEntry, inEntry };
        } catch (error) {
            await session.abortTransaction();
            throw error;
        } finally {
            session.endSession();
        }
    }

    /**
     * Get stock ledger history for a barcode.
     * @param {ObjectId} barcodeId - The barcode's ObjectId
     * @param {ObjectId} warehouseId - Optional warehouse filter
     * @param {Object} options - Pagination options
     * @returns {Promise<Array>} Ledger entries
     */
    static async getLedgerHistory(barcodeId, warehouseId = null, options = {}) {
        const { limit = 50, skip = 0 } = options;

        const query = { barcodeId };
        if (warehouseId) {
            query.warehouseId = warehouseId;
        }

        return await StockLedger.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate('warehouseId', 'warehouseName')
            .populate('createdBy', 'fullName');
    }
}

module.exports = StockService;
