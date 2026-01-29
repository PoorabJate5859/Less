/**
 * Stock Controller
 * Stock viewing and Admin-only adjustments.
 * 
 * CRITICAL RULES:
 * - Stock is derived ONLY from StockLedger
 * - NEVER update stock directly
 * - NEVER bypass StockLedger
 * - Use StockService only
 */

const { StockService, BarcodeService } = require('../services');
const StockLedger = require('../models/stockLedger.model');
const Barcode = require('../models/barcode.model');
const Color = require('../models/color.model');
const Item = require('../models/item.model');
const Warehouse = require('../models/warehouse.model');
const { logActivity } = require('../middleware');

/**
 * GET /api/stock/by-barcode/:barcodeId
 * Get current stock for a specific barcode (color).
 */
const getStockByBarcode = async (req, res, next) => {
    try {
        const { barcodeId } = req.params;
        const { warehouseId } = req.query;

        // Get barcode details
        const barcode = await Barcode.findById(barcodeId)
            .populate({
                path: 'colorId',
                populate: { path: 'itemId', select: 'itemCode itemName' }
            });

        if (!barcode) {
            return res.status(404).json({
                success: false,
                message: 'Barcode not found'
            });
        }

        let stockData;

        if (warehouseId) {
            // Get stock for specific warehouse
            const stock = await StockService.getCurrentStock(barcodeId, warehouseId);
            const warehouse = await Warehouse.findById(warehouseId);

            stockData = [{
                warehouseId,
                warehouseName: warehouse?.warehouseName,
                stock
            }];
        } else {
            // Get stock for all warehouses
            stockData = await StockService.getStockAllWarehouses(barcodeId);
        }

        res.json({
            success: true,
            data: {
                barcodeId: barcode._id,
                colorId: barcode.colorId?._id,
                colorName: barcode.colorId?.colorName,
                itemId: barcode.colorId?.itemId?._id,
                itemCode: barcode.colorId?.itemId?.itemCode,
                itemName: barcode.colorId?.itemId?.itemName,
                stockByWarehouse: stockData,
                totalStock: stockData.reduce((sum, w) => sum + w.stock, 0)
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/stock/by-product/:productId
 * Get stock summary for all colors of a product.
 */
const getStockByProduct = async (req, res, next) => {
    try {
        const { productId } = req.params;
        const { warehouseId } = req.query;

        // Validate product
        const product = await Item.findById(productId);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Get all colors for this product
        const colors = await Color.find({ itemId: productId, isActive: true });

        // Get stock for each color
        const colorStocks = await Promise.all(
            colors.map(async (color) => {
                const barcode = await Barcode.findOne({ colorId: color._id });

                if (!barcode) {
                    return {
                        colorId: color._id,
                        colorName: color.colorName,
                        barcodeId: null,
                        stock: 0
                    };
                }

                let stock;
                if (warehouseId) {
                    stock = await StockService.getCurrentStock(barcode._id, warehouseId);
                } else {
                    const allStock = await StockService.getStockAllWarehouses(barcode._id);
                    stock = allStock.reduce((sum, w) => sum + w.stock, 0);
                }

                return {
                    colorId: color._id,
                    colorName: color.colorName,
                    colorCode: color.colorCode,
                    barcodeId: barcode._id,
                    stock
                };
            })
        );

        const totalStock = colorStocks.reduce((sum, c) => sum + c.stock, 0);

        res.json({
            success: true,
            data: {
                productId: product._id,
                itemCode: product.itemCode,
                itemName: product.itemName,
                colors: colorStocks,
                totalStock
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/stock/ledger
 * Get stock ledger entries (paginated, read-only).
 */
const getStockLedger = async (req, res, next) => {
    try {
        const {
            barcodeId,
            warehouseId,
            transactionType,
            startDate,
            endDate,
            limit = 50,
            skip = 0
        } = req.query;

        const query = {};

        if (barcodeId) query.barcodeId = barcodeId;
        if (warehouseId) query.warehouseId = warehouseId;
        if (transactionType) query.transactionType = transactionType;

        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) query.createdAt.$gte = new Date(startDate);
            if (endDate) query.createdAt.$lte = new Date(endDate);
        }

        const entries = await StockLedger.find(query)
            .sort({ createdAt: -1 })
            .skip(parseInt(skip))
            .limit(parseInt(limit))
            .populate('warehouseId', 'warehouseName')
            .populate('createdBy', 'fullName')
            .populate({
                path: 'barcodeId',
                populate: {
                    path: 'colorId',
                    select: 'colorName itemId',
                    populate: { path: 'itemId', select: 'itemName itemCode' }
                }
            });

        const total = await StockLedger.countDocuments(query);

        res.json({
            success: true,
            data: entries,
            pagination: { total, limit: parseInt(limit), skip: parseInt(skip) }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/stock/adjustment
 * Manual stock adjustment (Admin only).
 * Creates ledger entry via StockService.
 */
const adjustStock = async (req, res, next) => {
    try {
        const { barcodeId, warehouseId, newQuantity, reason } = req.body;

        // Validate barcode
        const barcode = await Barcode.findById(barcodeId)
            .populate({
                path: 'colorId',
                populate: { path: 'itemId', select: 'itemName' }
            });

        if (!barcode) {
            return res.status(404).json({
                success: false,
                message: 'Barcode not found'
            });
        }

        // Validate warehouse
        const warehouse = await Warehouse.findById(warehouseId);
        if (!warehouse) {
            return res.status(404).json({
                success: false,
                message: 'Warehouse not found'
            });
        }

        // Get current stock before adjustment
        const previousStock = await StockService.getCurrentStock(barcodeId, warehouseId);

        // Perform adjustment via StockService (creates ledger entry)
        const ledgerEntry = await StockService.stockAdjustment({
            barcodeId,
            warehouseId,
            newQuantity,
            reason,
            userId: req.user.userId
        });

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'STOCK_ADJUSTMENT',
            entityType: 'StockLedger',
            entityId: ledgerEntry._id,
            previousValue: { stock: previousStock },
            newValue: {
                stock: newQuantity,
                reason,
                itemName: barcode.colorId?.itemId?.itemName,
                colorName: barcode.colorId?.colorName
            },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: 'Stock adjusted successfully',
            data: {
                ledgerEntryId: ledgerEntry._id,
                previousStock,
                newStock: newQuantity,
                difference: newQuantity - previousStock,
                reason
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/stock/low-stock
 * Get items with low stock.
 */
const getLowStock = async (req, res, next) => {
    try {
        const { threshold = 10, warehouseId, limit = 50 } = req.query;

        // Aggregate to find low stock items
        const pipeline = [
            { $sort: { barcodeId: 1, warehouseId: 1, createdAt: -1 } },
            {
                $group: {
                    _id: { barcodeId: '$barcodeId', warehouseId: '$warehouseId' },
                    runningBalance: { $first: '$runningBalance' },
                    barcodeId: { $first: '$barcodeId' },
                    warehouseId: { $first: '$warehouseId' }
                }
            },
            { $match: { runningBalance: { $lte: parseInt(threshold) } } },
            { $limit: parseInt(limit) }
        ];

        if (warehouseId) {
            pipeline.unshift({ $match: { warehouseId: new require('mongoose').Types.ObjectId(warehouseId) } });
        }

        const lowStockItems = await StockLedger.aggregate(pipeline);

        // Populate details
        const populated = await Promise.all(
            lowStockItems.map(async (item) => {
                const barcode = await Barcode.findById(item.barcodeId)
                    .populate({
                        path: 'colorId',
                        populate: { path: 'itemId', select: 'itemCode itemName' }
                    });
                const warehouse = await Warehouse.findById(item.warehouseId);

                return {
                    barcodeId: item.barcodeId,
                    colorName: barcode?.colorId?.colorName,
                    itemCode: barcode?.colorId?.itemId?.itemCode,
                    itemName: barcode?.colorId?.itemId?.itemName,
                    warehouseId: item.warehouseId,
                    warehouseName: warehouse?.warehouseName,
                    currentStock: item.runningBalance
                };
            })
        );

        res.json({
            success: true,
            data: populated.filter(p => p.itemName), // Filter out invalid entries
            threshold: parseInt(threshold)
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getStockByBarcode,
    getStockByProduct,
    getStockLedger,
    adjustStock,
    getLowStock
};
