/**
 * Stock Routes
 * Stock viewing and Admin-only adjustments.
 * 
 * CRITICAL RULES:
 * - Stock is READ-ONLY except Admin adjustments
 * - All mutations go through StockService → StockLedger
 */

const express = require('express');
const router = express.Router();
const stockController = require('../controllers/stock.controller');
const { authenticate, adminOnly, validate } = require('../middleware');
const { param, query, body } = require('express-validator');

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/stock/by-barcode/:barcodeId
 * Get current stock for a specific barcode
 */
router.get(
    '/by-barcode/:barcodeId',
    [
        param('barcodeId').isMongoId().withMessage('Invalid barcode ID'),
        query('warehouseId').optional().isMongoId().withMessage('Invalid warehouse ID')
    ],
    validate,
    stockController.getStockByBarcode
);

/**
 * GET /api/stock/by-product/:productId
 * Get stock summary for all colors of a product
 */
router.get(
    '/by-product/:productId',
    [
        param('productId').isMongoId().withMessage('Invalid product ID'),
        query('warehouseId').optional().isMongoId().withMessage('Invalid warehouse ID')
    ],
    validate,
    stockController.getStockByProduct
);

/**
 * GET /api/stock/ledger
 * Get stock ledger entries (paginated)
 */
router.get(
    '/ledger',
    [
        query('barcodeId').optional().isMongoId().withMessage('Invalid barcode ID'),
        query('warehouseId').optional().isMongoId().withMessage('Invalid warehouse ID'),
        query('transactionType').optional().isIn([
            'IN', 'OUT', 'ADJUSTMENT', 'TRANSFER_IN', 'TRANSFER_OUT',
            'SALE', 'PURCHASE', 'SALES_RETURN', 'PURCHASE_RETURN'
        ]).withMessage('Invalid transaction type'),
        query('startDate').optional().isISO8601().toDate(),
        query('endDate').optional().isISO8601().toDate(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('skip').optional().isInt({ min: 0 }).toInt()
    ],
    validate,
    stockController.getStockLedger
);

/**
 * GET /api/stock/low-stock
 * Get items with low stock
 */
router.get(
    '/low-stock',
    [
        query('threshold').optional().isInt({ min: 0 }).toInt(),
        query('warehouseId').optional().isMongoId().withMessage('Invalid warehouse ID'),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt()
    ],
    validate,
    stockController.getLowStock
);

// Admin-only routes below
router.use(adminOnly);

/**
 * POST /api/stock/adjustment
 * Manual stock adjustment (Admin only)
 */
router.post(
    '/adjustment',
    [
        body('barcodeId')
            .notEmpty().withMessage('Barcode ID is required')
            .isMongoId().withMessage('Invalid barcode ID'),
        body('warehouseId')
            .notEmpty().withMessage('Warehouse ID is required')
            .isMongoId().withMessage('Invalid warehouse ID'),
        body('newQuantity')
            .notEmpty().withMessage('New quantity is required')
            .isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer'),
        body('reason')
            .trim()
            .notEmpty().withMessage('Reason is required')
            .isLength({ min: 5, max: 500 }).withMessage('Reason must be 5-500 characters')
    ],
    validate,
    stockController.adjustStock
);

module.exports = router;
