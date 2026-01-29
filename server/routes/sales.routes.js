/**
 * Sales Routes
 * Sales invoice endpoints.
 * 
 * CRITICAL RULES:
 * - All sales are barcode-driven
 * - Modifications require updateStock flag
 */

const express = require('express');
const router = express.Router();
const salesController = require('../controllers/sales.controller');
const { authenticate, checkWarehouseAccess, validate } = require('../middleware');
const { body, param, query } = require('express-validator');

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/sales
 * List sales invoices
 */
router.get(
    '/',
    [
        query('warehouseId').optional().isMongoId().withMessage('Invalid warehouse ID'),
        query('customerId').optional().isMongoId().withMessage('Invalid customer ID'),
        query('status').optional().isIn(['ACTIVE', 'RETURNED', 'PARTIALLY_RETURNED', 'CANCELLED']),
        query('startDate').optional().isISO8601().toDate(),
        query('endDate').optional().isISO8601().toDate(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('skip').optional().isInt({ min: 0 }).toInt()
    ],
    validate,
    salesController.getInvoices
);

/**
 * GET /api/sales/:id
 * Get sales invoice by ID
 */
router.get(
    '/:id',
    param('id').isMongoId().withMessage('Invalid invoice ID'),
    validate,
    salesController.getInvoiceById
);

/**
 * GET /api/sales/:id/returnable-items
 * Get items that can be returned
 */
router.get(
    '/:id/returnable-items',
    param('id').isMongoId().withMessage('Invalid invoice ID'),
    validate,
    salesController.getReturnableItems
);

/**
 * POST /api/sales
 * Create new sales invoice
 */
router.post(
    '/',
    checkWarehouseAccess,
    [
        body('warehouseId')
            .notEmpty().withMessage('Warehouse is required')
            .isMongoId().withMessage('Invalid warehouse ID'),
        body('customerId')
            .optional()
            .isMongoId().withMessage('Invalid customer ID'),
        body('customerName')
            .optional()
            .trim()
            .isLength({ max: 200 }),
        body('items')
            .isArray({ min: 1 }).withMessage('At least one item is required'),
        body('items.*.barcodeId')
            .notEmpty().withMessage('Barcode ID is required for each item')
            .isMongoId().withMessage('Invalid barcode ID'),
        body('items.*.quantity')
            .isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
        body('items.*.unitPrice')
            .isFloat({ min: 0 }).withMessage('Unit price must be positive'),
        body('items.*.discountPercent')
            .optional()
            .isFloat({ min: 0, max: 100 }).withMessage('Discount must be 0-100%'),
        body('discountAmount')
            .optional()
            .isFloat({ min: 0 }).withMessage('Discount amount must be positive'),
        body('taxAmount')
            .optional()
            .isFloat({ min: 0 }).withMessage('Tax amount must be positive'),
        body('paymentMethod')
            .optional()
            .isIn(['CASH', 'CARD', 'UPI', 'CREDIT']).withMessage('Invalid payment method'),
        body('paymentStatus')
            .optional()
            .isIn(['PAID', 'PARTIAL', 'PENDING']).withMessage('Invalid payment status')
    ],
    validate,
    salesController.createInvoice
);

/**
 * PUT /api/sales/:id
 * Modify sales invoice (requires updateStock flag)
 */
router.put(
    '/:id',
    [
        param('id').isMongoId().withMessage('Invalid invoice ID'),
        body('updateStock')
            .notEmpty().withMessage('updateStock flag is required')
            .isBoolean().withMessage('updateStock must be true or false')
    ],
    validate,
    salesController.updateInvoice
);

/**
 * DELETE /api/sales/:id
 * Cancel sales invoice (requires updateStock flag)
 */
router.delete(
    '/:id',
    [
        param('id').isMongoId().withMessage('Invalid invoice ID'),
        body('updateStock')
            .notEmpty().withMessage('updateStock flag is required')
            .isBoolean().withMessage('updateStock must be true or false')
    ],
    validate,
    salesController.deleteInvoice
);

/**
 * POST /api/sales/:id/print
 * Get print payload for invoice
 */
router.post(
    '/:id/print',
    param('id').isMongoId().withMessage('Invalid invoice ID'),
    validate,
    salesController.printInvoice
);

module.exports = router;
