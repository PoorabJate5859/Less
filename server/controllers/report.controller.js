/**
 * Report Controller
 * READ-ONLY reporting with aggregation pipelines.
 * 
 * SYSTEM LOCK:
 * - StockLedger is single source of truth
 * - NO data mutation
 * - All reports are derived
 */

const mongoose = require('mongoose');
const Invoice = require('../models/invoice.model');
const InvoiceItem = require('../models/invoiceItem.model');
const PurchaseBill = require('../models/purchaseBill.model');
const PurchaseBillItem = require('../models/purchaseBillItem.model');
const SalesReturn = require('../models/salesReturn.model');
const PurchaseReturn = require('../models/purchaseReturn.model');
const StockLedger = require('../models/stockLedger.model');
const Expense = require('../models/expense.model');
const ActivityLog = require('../models/activityLog.model');
const Barcode = require('../models/barcode.model');
const Color = require('../models/color.model');
const Item = require('../models/item.model');
const Warehouse = require('../models/warehouse.model');

// ==================== SALES REPORTS ====================

/**
 * GET /api/reports/sales/daily
 * Daily sales summary.
 */
const getDailySales = async (req, res, next) => {
    try {
        const { date, warehouseId } = req.query;
        const targetDate = date ? new Date(date) : new Date();
        const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
        const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

        const matchStage = {
            invoiceDate: { $gte: startOfDay, $lte: endOfDay },
            status: 'ACTIVE'
        };
        if (warehouseId) matchStage.warehouseId = new mongoose.Types.ObjectId(warehouseId);

        const summary = await Invoice.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: null,
                    totalInvoices: { $sum: 1 },
                    grossSales: { $sum: '$subtotal' },
                    totalDiscount: { $sum: '$discountAmount' },
                    totalTax: { $sum: '$taxAmount' },
                    netSales: { $sum: { $toDouble: '$grandTotal' } }
                }
            }
        ]);

        // Get returns for the day
        const returns = await SalesReturn.aggregate([
            {
                $match: {
                    salesReturnDate: { $gte: startOfDay, $lte: endOfDay },
                    status: 'COMPLETED'
                }
            },
            { $group: { _id: null, totalReturns: { $sum: '$totalReturnAmount' } } }
        ]);

        res.json({
            success: true,
            data: {
                date: startOfDay,
                ...summary[0] || { totalInvoices: 0, grossSales: 0, totalDiscount: 0, totalTax: 0, netSales: 0 },
                totalReturns: returns[0]?.totalReturns || 0,
                actualSales: (summary[0]?.netSales || 0) - (returns[0]?.totalReturns || 0)
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/reports/sales/range
 * Sales by date range.
 */
const getSalesRange = async (req, res, next) => {
    try {
        const { startDate, endDate, warehouseId, groupBy = 'day' } = req.query;

        const matchStage = { status: 'ACTIVE' };
        if (warehouseId) matchStage.warehouseId = new mongoose.Types.ObjectId(warehouseId);
        if (startDate || endDate) {
            matchStage.invoiceDate = {};
            if (startDate) matchStage.invoiceDate.$gte = new Date(startDate);
            if (endDate) matchStage.invoiceDate.$lte = new Date(endDate);
        }

        const groupFormat = groupBy === 'month'
            ? { $dateToString: { format: '%Y-%m', date: '$invoiceDate' } }
            : { $dateToString: { format: '%Y-%m-%d', date: '$invoiceDate' } };

        const sales = await Invoice.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: groupFormat,
                    invoiceCount: { $sum: 1 },
                    totalSales: { $sum: { $toDouble: '$grandTotal' } }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        const grandTotal = sales.reduce((sum, s) => sum + s.totalSales, 0);

        res.json({
            success: true,
            data: { sales, grandTotal, invoiceCount: sales.reduce((sum, s) => sum + s.invoiceCount, 0) }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/reports/sales/by-product
 * Sales by product.
 */
const getSalesByProduct = async (req, res, next) => {
    try {
        const { startDate, endDate, categoryId, limit = 50 } = req.query;

        const matchStage = {};
        if (startDate || endDate) {
            matchStage.createdAt = {};
            if (startDate) matchStage.createdAt.$gte = new Date(startDate);
            if (endDate) matchStage.createdAt.$lte = new Date(endDate);
        }

        const sales = await InvoiceItem.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: '$itemId',
                    itemName: { $first: '$itemName' },
                    totalQty: { $sum: '$quantity' },
                    totalAmount: { $sum: '$lineTotal' }
                }
            },
            { $sort: { totalAmount: -1 } },
            { $limit: parseInt(limit) }
        ]);

        res.json({
            success: true,
            data: sales
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/reports/sales/by-color
 * Sales by color (barcode-based).
 */
const getSalesByColor = async (req, res, next) => {
    try {
        const { startDate, endDate, productId, limit = 50 } = req.query;

        const matchStage = {};
        if (startDate || endDate) {
            matchStage.createdAt = {};
            if (startDate) matchStage.createdAt.$gte = new Date(startDate);
            if (endDate) matchStage.createdAt.$lte = new Date(endDate);
        }
        if (productId) matchStage.itemId = new mongoose.Types.ObjectId(productId);

        const sales = await InvoiceItem.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: { itemId: '$itemId', colorId: '$colorId' },
                    itemName: { $first: '$itemName' },
                    colorName: { $first: '$colorName' },
                    totalQty: { $sum: '$quantity' },
                    totalAmount: { $sum: '$lineTotal' }
                }
            },
            { $sort: { totalAmount: -1 } },
            { $limit: parseInt(limit) }
        ]);

        res.json({
            success: true,
            data: sales
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/reports/sales/by-customer
 * Sales by customer.
 */
const getSalesByCustomer = async (req, res, next) => {
    try {
        const { startDate, endDate, limit = 50 } = req.query;

        const matchStage = { status: 'ACTIVE', customerId: { $ne: null } };
        if (startDate || endDate) {
            matchStage.invoiceDate = {};
            if (startDate) matchStage.invoiceDate.$gte = new Date(startDate);
            if (endDate) matchStage.invoiceDate.$lte = new Date(endDate);
        }

        const sales = await Invoice.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: '$customerId',
                    customerName: { $first: '$customerName' },
                    invoiceCount: { $sum: 1 },
                    totalAmount: { $sum: { $toDouble: '$grandTotal' } }
                }
            },
            { $sort: { totalAmount: -1 } },
            { $limit: parseInt(limit) }
        ]);

        res.json({
            success: true,
            data: sales
        });
    } catch (error) {
        next(error);
    }
};

// ==================== PURCHASE REPORTS ====================

/**
 * GET /api/reports/purchases/range
 * Purchases by date range.
 */
const getPurchasesRange = async (req, res, next) => {
    try {
        const { startDate, endDate, warehouseId, groupBy = 'day' } = req.query;

        const matchStage = { status: 'ACTIVE' };
        if (warehouseId) matchStage.warehouseId = new mongoose.Types.ObjectId(warehouseId);
        if (startDate || endDate) {
            matchStage.purchaseDate = {};
            if (startDate) matchStage.purchaseDate.$gte = new Date(startDate);
            if (endDate) matchStage.purchaseDate.$lte = new Date(endDate);
        }

        const groupFormat = groupBy === 'month'
            ? { $dateToString: { format: '%Y-%m', date: '$purchaseDate' } }
            : { $dateToString: { format: '%Y-%m-%d', date: '$purchaseDate' } };

        const purchases = await PurchaseBill.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: groupFormat,
                    billCount: { $sum: 1 },
                    totalPurchases: { $sum: { $toDouble: '$grandTotal' } }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        res.json({
            success: true,
            data: purchases
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/reports/purchases/by-supplier
 * Purchases by supplier.
 */
const getPurchasesBySupplier = async (req, res, next) => {
    try {
        const { startDate, endDate, limit = 50 } = req.query;

        const matchStage = { status: 'ACTIVE' };
        if (startDate || endDate) {
            matchStage.purchaseDate = {};
            if (startDate) matchStage.purchaseDate.$gte = new Date(startDate);
            if (endDate) matchStage.purchaseDate.$lte = new Date(endDate);
        }

        const purchases = await PurchaseBill.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: '$supplierId',
                    supplierName: { $first: '$supplierName' },
                    billCount: { $sum: 1 },
                    totalAmount: { $sum: { $toDouble: '$grandTotal' } }
                }
            },
            { $sort: { totalAmount: -1 } },
            { $limit: parseInt(limit) }
        ]);

        res.json({
            success: true,
            data: purchases
        });
    } catch (error) {
        next(error);
    }
};

// ==================== STOCK REPORTS ====================

/**
 * GET /api/reports/stock/current
 * Current stock balance (derived from StockLedger).
 */
const getCurrentStock = async (req, res, next) => {
    try {
        const { warehouseId, categoryId, lowStockOnly, limit = 100 } = req.query;

        const matchStage = {};
        if (warehouseId) matchStage.warehouseId = new mongoose.Types.ObjectId(warehouseId);

        const stock = await StockLedger.aggregate([
            { $match: matchStage },
            { $sort: { barcodeId: 1, warehouseId: 1, createdAt: -1 } },
            {
                $group: {
                    _id: { barcodeId: '$barcodeId', warehouseId: '$warehouseId' },
                    currentStock: { $first: '$runningBalance' },
                    barcodeId: { $first: '$barcodeId' },
                    warehouseId: { $first: '$warehouseId' }
                }
            },
            ...(lowStockOnly === 'true' ? [{ $match: { currentStock: { $lte: 10 } } }] : []),
            { $limit: parseInt(limit) }
        ]);

        // Populate details
        const populated = await Promise.all(
            stock.map(async (item) => {
                const barcode = await Barcode.findById(item.barcodeId)
                    .populate({ path: 'colorId', populate: { path: 'itemId', select: 'itemCode itemName categoryId' } });
                const warehouse = await Warehouse.findById(item.warehouseId);

                return {
                    barcodeId: item.barcodeId,
                    colorName: barcode?.colorId?.colorName,
                    itemCode: barcode?.colorId?.itemId?.itemCode,
                    itemName: barcode?.colorId?.itemId?.itemName,
                    categoryId: barcode?.colorId?.itemId?.categoryId,
                    warehouseId: item.warehouseId,
                    warehouseName: warehouse?.warehouseName,
                    currentStock: item.currentStock
                };
            })
        );

        res.json({
            success: true,
            data: populated.filter(p => p.itemName)
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/reports/stock/movement
 * Stock movement report.
 */
const getStockMovement = async (req, res, next) => {
    try {
        const { startDate, endDate, warehouseId, transactionType } = req.query;

        const matchStage = {};
        if (warehouseId) matchStage.warehouseId = new mongoose.Types.ObjectId(warehouseId);
        if (transactionType) matchStage.transactionType = transactionType;
        if (startDate || endDate) {
            matchStage.createdAt = {};
            if (startDate) matchStage.createdAt.$gte = new Date(startDate);
            if (endDate) matchStage.createdAt.$lte = new Date(endDate);
        }

        const movement = await StockLedger.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: '$transactionType',
                    count: { $sum: 1 },
                    totalIn: { $sum: { $cond: [{ $gt: ['$quantity', 0] }, '$quantity', 0] } },
                    totalOut: { $sum: { $cond: [{ $lt: ['$quantity', 0] }, { $abs: '$quantity' }, 0] } }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        res.json({
            success: true,
            data: movement
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/reports/stock/warehouse-summary
 * Warehouse-wise stock summary.
 */
const getWarehouseStockSummary = async (req, res, next) => {
    try {
        const summary = await StockLedger.aggregate([
            { $sort: { barcodeId: 1, warehouseId: 1, createdAt: -1 } },
            {
                $group: {
                    _id: { barcodeId: '$barcodeId', warehouseId: '$warehouseId' },
                    currentStock: { $first: '$runningBalance' },
                    warehouseId: { $first: '$warehouseId' }
                }
            },
            {
                $group: {
                    _id: '$warehouseId',
                    totalItems: { $sum: 1 },
                    totalStock: { $sum: '$currentStock' }
                }
            }
        ]);

        // Populate warehouse names
        const populated = await Promise.all(
            summary.map(async (item) => {
                const warehouse = await Warehouse.findById(item._id);
                return {
                    warehouseId: item._id,
                    warehouseName: warehouse?.warehouseName,
                    totalItems: item.totalItems,
                    totalStock: item.totalStock
                };
            })
        );

        res.json({
            success: true,
            data: populated
        });
    } catch (error) {
        next(error);
    }
};

// ==================== EXPENSE REPORTS ====================

/**
 * GET /api/reports/expenses/summary
 * Expense summary by category.
 */
const getExpenseSummary = async (req, res, next) => {
    try {
        const { startDate, endDate, warehouseId } = req.query;

        const matchStage = { status: 'ACTIVE' };
        if (warehouseId) matchStage.warehouseId = new mongoose.Types.ObjectId(warehouseId);
        if (startDate || endDate) {
            matchStage.expenseDate = {};
            if (startDate) matchStage.expenseDate.$gte = new Date(startDate);
            if (endDate) matchStage.expenseDate.$lte = new Date(endDate);
        }

        const expenses = await Expense.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: '$expenseCategory',
                    count: { $sum: 1 },
                    totalAmount: { $sum: '$amount' }
                }
            },
            { $sort: { totalAmount: -1 } }
        ]);

        const grandTotal = expenses.reduce((sum, e) => sum + e.totalAmount, 0);

        res.json({
            success: true,
            data: { byCategory: expenses, grandTotal }
        });
    } catch (error) {
        next(error);
    }
};

// ==================== AUDIT REPORTS ====================

/**
 * GET /api/reports/audit/activity
 * User activity summary.
 */
const getActivitySummary = async (req, res, next) => {
    try {
        const { startDate, endDate, userId } = req.query;

        const matchStage = {};
        if (userId) matchStage.userId = new mongoose.Types.ObjectId(userId);
        if (startDate || endDate) {
            matchStage.createdAt = {};
            if (startDate) matchStage.createdAt.$gte = new Date(startDate);
            if (endDate) matchStage.createdAt.$lte = new Date(endDate);
        }

        const activity = await ActivityLog.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: { userId: '$userId', action: '$action' },
                    count: { $sum: 1 }
                }
            },
            {
                $group: {
                    _id: '$_id.userId',
                    actions: {
                        $push: {
                            action: '$_id.action',
                            count: '$count'
                        }
                    },
                    totalActions: { $sum: '$count' }
                }
            },
            { $sort: { totalActions: -1 } }
        ]);

        res.json({
            success: true,
            data: activity
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/reports/audit/actions
 * Action-wise counts.
 */
const getActionCounts = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.query;

        const matchStage = {};
        if (startDate || endDate) {
            matchStage.createdAt = {};
            if (startDate) matchStage.createdAt.$gte = new Date(startDate);
            if (endDate) matchStage.createdAt.$lte = new Date(endDate);
        }

        const actions = await ActivityLog.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: '$action',
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } }
        ]);

        res.json({
            success: true,
            data: actions
        });
    } catch (error) {
        next(error);
    }
};

// ==================== DASHBOARD ====================

/**
 * GET /api/reports/dashboard
 * Dashboard summary.
 */
const getDashboard = async (req, res, next) => {
    try {
        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        // Today's sales
        const todaySales = await Invoice.aggregate([
            { $match: { invoiceDate: { $gte: startOfDay, $lte: endOfDay }, status: 'ACTIVE' } },
            { $group: { _id: null, total: { $sum: { $toDouble: '$grandTotal' } }, count: { $sum: 1 } } }
        ]);

        // Month's sales
        const monthSales = await Invoice.aggregate([
            { $match: { invoiceDate: { $gte: startOfMonth }, status: 'ACTIVE' } },
            { $group: { _id: null, total: { $sum: { $toDouble: '$grandTotal' } }, count: { $sum: 1 } } }
        ]);

        // Today's purchases
        const todayPurchases = await PurchaseBill.aggregate([
            { $match: { purchaseDate: { $gte: startOfDay, $lte: endOfDay }, status: 'ACTIVE' } },
            { $group: { _id: null, total: { $sum: { $toDouble: '$grandTotal' } }, count: { $sum: 1 } } }
        ]);

        // Low stock count
        const lowStockCount = await StockLedger.aggregate([
            { $sort: { barcodeId: 1, warehouseId: 1, createdAt: -1 } },
            { $group: { _id: { barcodeId: '$barcodeId', warehouseId: '$warehouseId' }, stock: { $first: '$runningBalance' } } },
            { $match: { stock: { $lte: 10 } } },
            { $count: 'count' }
        ]);

        res.json({
            success: true,
            data: {
                todaySales: todaySales[0]?.total || 0,
                todaySalesCount: todaySales[0]?.count || 0,
                monthSales: monthSales[0]?.total || 0,
                monthSalesCount: monthSales[0]?.count || 0,
                todayPurchases: todayPurchases[0]?.total || 0,
                todayPurchasesCount: todayPurchases[0]?.count || 0,
                lowStockItems: lowStockCount[0]?.count || 0
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    // Sales
    getDailySales,
    getSalesRange,
    getSalesByProduct,
    getSalesByColor,
    getSalesByCustomer,
    // Purchases
    getPurchasesRange,
    getPurchasesBySupplier,
    // Stock
    getCurrentStock,
    getStockMovement,
    getWarehouseStockSummary,
    // Expenses
    getExpenseSummary,
    // Audit
    getActivitySummary,
    getActionCounts,
    // Dashboard
    getDashboard
};
