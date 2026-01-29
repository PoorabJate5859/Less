/**
 * Purchase Return Routes
 * Purchase return endpoints.
 * 
 * CRITICAL RULES:
 * - Returns NEVER modify original purchase bills
 * - All returns require updateStock flag
 * - All items require barcodeId
 */

const express = require('express');
const router = express.Router();
const purchaseReturnController = require('../controllers/purchaseReturn.controller');
const { authenticate, checkWarehouseAccess, validate } = require('../middleware');
const { body, param, query } = require('express-validator');

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/purchase-returns
 * List purchase returns
 */
router.get(
    '/',
    [
        query('warehouseId').optional().isMongoId().withMessage('Invalid warehouse ID'),
        query('supplierId').optional().isMongoId().withMessage('Invalid supplier ID'),
        query('startDate').optional().isISO8601().toDate(),
        query('endDate').optional().isISO8601().toDate(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('skip').optional().isInt({ min: 0 }).toInt()
    ],
    validate,
    purchaseReturnController.getPurchaseReturns
);

/**
 * GET /api/purchase-returns/:id
 * Get purchase return by ID
 */
router.get(
    '/:id',
    param('id').isMongoId().withMessage('Invalid purchase return ID'),
    validate,
    purchaseReturnController.getPurchaseReturnById
);

/**
 * GET /api/purchase-returns/by-purchase/:purchaseId
 * Get all returns for a specific purchase bill
 */
router.get(
    '/by-purchase/:purchaseId',
    param('purchaseId').isMongoId().withMessage('Invalid purchase bill ID'),
    validate,
    purchaseReturnController.getReturnsByPurchase
);

/**
 * POST /api/purchase-returns
 * Create new purchase return
 */
router.post(
    '/',
    checkWarehouseAccess,
    [
        body('originalPurchaseId')
            .notEmpty().withMessage('Original purchase ID is required')
            .isMongoId().withMessage('Invalid purchase ID'),
        body('warehouseId')
            .optional()
            .isMongoId().withMessage('Invalid warehouse ID'),
        body('supplierId')
            .optional()
            .isMongoId().withMessage('Invalid supplier ID'),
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
    purchaseReturnController.createPurchaseReturn
);

/**
 * POST /api/purchase-returns/:id/print
 * Get print payload for purchase return
 */
router.post(
    '/:id/print',
    param('id').isMongoId().withMessage('Invalid purchase return ID'),
    validate,
    purchaseReturnController.printPurchaseReturn
);

module.exports = router;
