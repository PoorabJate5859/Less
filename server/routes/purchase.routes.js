/**
 * Purchase Routes
 * Purchase bill endpoints.
 * 
 * CRITICAL RULES:
 * - All purchases are barcode-driven
 * - Modifications require updateStock flag
 */

const express = require('express');
const router = express.Router();
const purchaseController = require('../controllers/purchase.controller');
const { authenticate, checkWarehouseAccess, validate } = require('../middleware');
const { body, param, query } = require('express-validator');

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/purchases
 * List purchase bills
 */
router.get(
    '/',
    [
        query('warehouseId').optional().isMongoId().withMessage('Invalid warehouse ID'),
        query('supplierId').optional().isMongoId().withMessage('Invalid supplier ID'),
        query('status').optional().isIn(['ACTIVE', 'RETURNED', 'PARTIALLY_RETURNED', 'CANCELLED']),
        query('startDate').optional().isISO8601().toDate(),
        query('endDate').optional().isISO8601().toDate(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('skip').optional().isInt({ min: 0 }).toInt()
    ],
    validate,
    purchaseController.getPurchaseBills
);

/**
 * GET /api/purchases/:id
 * Get purchase bill by ID
 */
router.get(
    '/:id',
    param('id').isMongoId().withMessage('Invalid purchase bill ID'),
    validate,
    purchaseController.getPurchaseBillById
);

/**
 * GET /api/purchases/:id/returnable-items
 * Get items that can be returned
 */
router.get(
    '/:id/returnable-items',
    param('id').isMongoId().withMessage('Invalid purchase bill ID'),
    validate,
    purchaseController.getReturnableItems
);

/**
 * POST /api/purchases
 * Create new purchase bill
 */
router.post(
    '/',
    checkWarehouseAccess,
    [
        body('warehouseId')
            .notEmpty().withMessage('Warehouse is required')
            .isMongoId().withMessage('Invalid warehouse ID'),
        body('supplierId')
            .optional()
            .isMongoId().withMessage('Invalid supplier ID'),
        body('supplierName')
            .optional()
            .trim()
            .isLength({ max: 200 }),
        body('supplierInvoiceNumber')
            .optional()
            .trim()
            .isLength({ max: 100 }),
        body('items')
            .isArray({ min: 1 }).withMessage('At least one item is required'),
        body('items.*.barcodeId')
            .notEmpty().withMessage('Barcode ID is required for each item')
            .isMongoId().withMessage('Invalid barcode ID'),
        body('items.*.quantity')
            .isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
        body('items.*.unitCost')
            .isFloat({ min: 0 }).withMessage('Unit cost must be positive'),
        body('discountAmount')
            .optional()
            .isFloat({ min: 0 }).withMessage('Discount amount must be positive'),
        body('taxAmount')
            .optional()
            .isFloat({ min: 0 }).withMessage('Tax amount must be positive'),
        body('paymentMethod')
            .optional()
            .isIn(['CASH', 'BANK', 'UPI', 'CREDIT']).withMessage('Invalid payment method'),
        body('paymentStatus')
            .optional()
            .isIn(['PAID', 'PARTIAL', 'PENDING']).withMessage('Invalid payment status')
    ],
    validate,
    purchaseController.createPurchaseBill
);

/**
 * PUT /api/purchases/:id
 * Modify purchase bill (requires updateStock flag)
 */
router.put(
    '/:id',
    [
        param('id').isMongoId().withMessage('Invalid purchase bill ID'),
        body('updateStock')
            .notEmpty().withMessage('updateStock flag is required')
            .isBoolean().withMessage('updateStock must be true or false')
    ],
    validate,
    purchaseController.updatePurchaseBill
);

/**
 * DELETE /api/purchases/:id
 * Cancel purchase bill (requires updateStock flag)
 */
router.delete(
    '/:id',
    [
        param('id').isMongoId().withMessage('Invalid purchase bill ID'),
        body('updateStock')
            .notEmpty().withMessage('updateStock flag is required')
            .isBoolean().withMessage('updateStock must be true or false')
    ],
    validate,
    purchaseController.deletePurchaseBill
);

/**
 * POST /api/purchases/:id/print
 * Get print payload for purchase bill
 */
router.post(
    '/:id/print',
    param('id').isMongoId().withMessage('Invalid purchase bill ID'),
    validate,
    purchaseController.printPurchaseBill
);

module.exports = router;
