/**
 * Report Routes
 * READ-ONLY reporting endpoints.
 * 
 * SYSTEM LOCK:
 * - NO data mutation
 * - All data derived via aggregation
 */

const express = require('express');
const router = express.Router();
const reportController = require('../controllers/report.controller');
const { authenticate, adminOnly, validate } = require('../middleware');
const { query } = require('express-validator');

// All routes require authentication
router.use(authenticate);

// Common date range validation
const dateRangeValidation = [
    query('startDate').optional().isISO8601().toDate(),
    query('endDate').optional().isISO8601().toDate()
];

// ==================== DASHBOARD ====================

/**
 * GET /api/reports/dashboard
 * Dashboard summary
 */
router.get('/dashboard', reportController.getDashboard);

// ==================== SALES REPORTS ====================

/**
 * GET /api/reports/sales/daily
 * Daily sales summary
 */
router.get(
    '/sales/daily',
    [
        query('date').optional().isISO8601().toDate(),
        query('warehouseId').optional().isMongoId()
    ],
    validate,
    reportController.getDailySales
);

/**
 * GET /api/reports/sales/range
 * Sales by date range
 */
router.get(
    '/sales/range',
    [
        ...dateRangeValidation,
        query('warehouseId').optional().isMongoId(),
        query('groupBy').optional().isIn(['day', 'month'])
    ],
    validate,
    reportController.getSalesRange
);

/**
 * GET /api/reports/sales/by-product
 * Sales by product
 */
router.get(
    '/sales/by-product',
    [
        ...dateRangeValidation,
        query('categoryId').optional().isMongoId(),
        query('limit').optional().isInt({ min: 1, max: 200 }).toInt()
    ],
    validate,
    reportController.getSalesByProduct
);

/**
 * GET /api/reports/sales/by-color
 * Sales by color (barcode-based)
 */
router.get(
    '/sales/by-color',
    [
        ...dateRangeValidation,
        query('productId').optional().isMongoId(),
        query('limit').optional().isInt({ min: 1, max: 200 }).toInt()
    ],
    validate,
    reportController.getSalesByColor
);

/**
 * GET /api/reports/sales/by-customer
 * Sales by customer
 */
router.get(
    '/sales/by-customer',
    [
        ...dateRangeValidation,
        query('limit').optional().isInt({ min: 1, max: 200 }).toInt()
    ],
    validate,
    reportController.getSalesByCustomer
);

// ==================== PURCHASE REPORTS ====================

/**
 * GET /api/reports/purchases/range
 * Purchases by date range
 */
router.get(
    '/purchases/range',
    [
        ...dateRangeValidation,
        query('warehouseId').optional().isMongoId(),
        query('groupBy').optional().isIn(['day', 'month'])
    ],
    validate,
    reportController.getPurchasesRange
);

/**
 * GET /api/reports/purchases/by-supplier
 * Purchases by supplier
 */
router.get(
    '/purchases/by-supplier',
    [
        ...dateRangeValidation,
        query('limit').optional().isInt({ min: 1, max: 200 }).toInt()
    ],
    validate,
    reportController.getPurchasesBySupplier
);

// ==================== STOCK REPORTS ====================

/**
 * GET /api/reports/stock/current
 * Current stock balance
 */
router.get(
    '/stock/current',
    [
        query('warehouseId').optional().isMongoId(),
        query('categoryId').optional().isMongoId(),
        query('lowStockOnly').optional().isBoolean(),
        query('limit').optional().isInt({ min: 1, max: 500 }).toInt()
    ],
    validate,
    reportController.getCurrentStock
);

/**
 * GET /api/reports/stock/movement
 * Stock movement report (Admin only)
 */
router.get(
    '/stock/movement',
    adminOnly,
    [
        ...dateRangeValidation,
        query('warehouseId').optional().isMongoId(),
        query('transactionType').optional().isIn([
            'IN', 'OUT', 'ADJUSTMENT', 'TRANSFER_IN', 'TRANSFER_OUT',
            'SALE', 'PURCHASE', 'SALES_RETURN', 'PURCHASE_RETURN'
        ])
    ],
    validate,
    reportController.getStockMovement
);

/**
 * GET /api/reports/stock/warehouse-summary
 * Warehouse-wise stock summary
 */
router.get(
    '/stock/warehouse-summary',
    reportController.getWarehouseStockSummary
);

// ==================== EXPENSE REPORTS ====================

/**
 * GET /api/reports/expenses/summary
 * Expense summary by category
 */
router.get(
    '/expenses/summary',
    [
        ...dateRangeValidation,
        query('warehouseId').optional().isMongoId()
    ],
    validate,
    reportController.getExpenseSummary
);

// ==================== AUDIT REPORTS (Admin Only) ====================

/**
 * GET /api/reports/audit/activity
 * User activity summary
 */
router.get(
    '/audit/activity',
    adminOnly,
    [
        ...dateRangeValidation,
        query('userId').optional().isMongoId()
    ],
    validate,
    reportController.getActivitySummary
);

/**
 * GET /api/reports/audit/actions
 * Action-wise counts
 */
router.get(
    '/audit/actions',
    adminOnly,
    dateRangeValidation,
    validate,
    reportController.getActionCounts
);

module.exports = router;
