/**
 * Sales Return Routes
 * Sales return endpoints.
 * 
 * CRITICAL RULES:
 * - Returns NEVER modify original invoices
 * - All returns require updateStock flag
 * - All items require barcodeId
 */

const express = require('express');
const router = express.Router();
const salesReturnController = require('../controllers/salesReturn.controller');
const { authenticate, checkWarehouseAccess, validate } = require('../middleware');
const { body, param, query } = require('express-validator');

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/sales-returns
 * List sales returns
 */
router.get(
    '/',
    [
        query('warehouseId').optional().isMongoId().withMessage('Invalid warehouse ID'),
        query('customerId').optional().isMongoId().withMessage('Invalid customer ID'),
        query('startDate').optional().isISO8601().toDate(),
        query('endDate').optional().isISO8601().toDate(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('skip').optional().isInt({ min: 0 }).toInt()
    ],
    validate,
    salesReturnController.getSalesReturns
);

/**
 * GET /api/sales-returns/:id
 * Get sales return by ID
 */
router.get(
    '/:id',
    param('id').isMongoId().withMessage('Invalid sales return ID'),
    validate,
    salesReturnController.getSalesReturnById
);

/**
 * GET /api/sales-returns/by-invoice/:invoiceId
 * Get all returns for a specific invoice
 */
router.get(
    '/by-invoice/:invoiceId',
    param('invoiceId').isMongoId().withMessage('Invalid invoice ID'),
    validate,
    salesReturnController.getReturnsByInvoice
);

/**
 * POST /api/sales-returns
 * Create new sales return
 */
router.post(
    '/',
    checkWarehouseAccess,
    [
        body('originalInvoiceId')
            .notEmpty().withMessage('Original invoice ID is required')
            .isMongoId().withMessage('Invalid invoice ID'),
        body('warehouseId')
            .optional()
            .isMongoId().withMessage('Invalid warehouse ID'),
        body('customerId')
            .optional()
            .isMongoId().withMessage('Invalid customer ID'),
        body('updateStock')
            .notEmpty().withMessage('updateStock flag is required')
            .isBoolean().withMessage('updateStock must be true or false'),
        body('items')
            .isArray({ min: 1 }).withMessage('At least one return item is required'),
        body('items.*.barcodeId')
            .notEmpty().withMessage('Barcode ID is required for each return item')
            .isMongoId().withMessage('Invalid barcode ID'),
        body('items.*.returnQty')
            .isInt({ min: 1 }).withMessage('Return quantity must be at least 1'),
        body('items.*.returnPrice')
            .isFloat({ min: 0 }).withMessage('Return price must be positive'),
        body('remarks')
            .optional()
            .trim()
            .isLength({ max: 500 }).withMessage('Remarks too long')
    ],
    validate,
    salesReturnController.createSalesReturn
);

/**
 * POST /api/sales-returns/:id/print
 * Get print payload for sales return
 */
router.post(
    '/:id/print',
    param('id').isMongoId().withMessage('Invalid sales return ID'),
    validate,
    salesReturnController.printSalesReturn
);

module.exports = router;
