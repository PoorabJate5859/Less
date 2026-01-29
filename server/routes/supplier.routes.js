/**
 * Supplier Routes
 * Supplier management endpoints.
 */

const express = require('express');
const router = express.Router();
const supplierController = require('../controllers/supplier.controller');
const { authenticate, adminOnly, validate } = require('../middleware');
const { body, param, query } = require('express-validator');

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/suppliers
 * List suppliers
 */
router.get(
    '/',
    [
        query('search').optional().trim(),
        query('includeInactive').optional().isBoolean(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('skip').optional().isInt({ min: 0 }).toInt()
    ],
    validate,
    supplierController.getSuppliers
);

/**
 * GET /api/suppliers/:id
 * Get supplier details
 */
router.get(
    '/:id',
    param('id').isMongoId().withMessage('Invalid supplier ID'),
    validate,
    supplierController.getSupplierById
);

/**
 * GET /api/suppliers/:id/purchases
 * Get supplier purchase history
 */
router.get(
    '/:id/purchases',
    [
        param('id').isMongoId().withMessage('Invalid supplier ID'),
        query('startDate').optional().isISO8601().toDate(),
        query('endDate').optional().isISO8601().toDate(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('skip').optional().isInt({ min: 0 }).toInt()
    ],
    validate,
    supplierController.getSupplierPurchases
);

/**
 * GET /api/suppliers/:id/dues
 * Get supplier due amount
 */
router.get(
    '/:id/dues',
    param('id').isMongoId().withMessage('Invalid supplier ID'),
    validate,
    supplierController.getSupplierDues
);

// Admin-only routes below
router.use(adminOnly);

/**
 * POST /api/suppliers
 * Create new supplier
 */
router.post(
    '/',
    [
        body('supplierName')
            .trim()
            .notEmpty().withMessage('Supplier name is required')
            .isLength({ max: 200 }),
        body('phone')
            .optional()
            .trim()
            .isLength({ max: 20 }),
        body('email')
            .optional()
            .isEmail().withMessage('Invalid email'),
        body('gstNumber')
            .optional()
            .trim()
            .isLength({ max: 20 })
    ],
    validate,
    supplierController.createSupplier
);

/**
 * PUT /api/suppliers/:id
 * Update supplier
 */
router.put(
    '/:id',
    [
        param('id').isMongoId().withMessage('Invalid supplier ID'),
        body('supplierName').optional().trim().isLength({ max: 200 }),
        body('phone').optional().trim().isLength({ max: 20 }),
        body('email').optional().isEmail()
    ],
    validate,
    supplierController.updateSupplier
);

/**
 * PATCH /api/suppliers/:id/disable
 * Disable supplier
 */
router.patch(
    '/:id/disable',
    param('id').isMongoId().withMessage('Invalid supplier ID'),
    validate,
    supplierController.disableSupplier
);

module.exports = router;
