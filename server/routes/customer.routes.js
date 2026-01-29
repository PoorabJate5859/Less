/**
 * Customer Routes
 * Customer management endpoints.
 */

const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customer.controller');
const { authenticate, adminOnly, validate } = require('../middleware');
const { body, param, query } = require('express-validator');

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/customers
 * List customers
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
    customerController.getCustomers
);

/**
 * GET /api/customers/:id
 * Get customer details
 */
router.get(
    '/:id',
    param('id').isMongoId().withMessage('Invalid customer ID'),
    validate,
    customerController.getCustomerById
);

/**
 * GET /api/customers/:id/sales
 * Get customer sales history
 */
router.get(
    '/:id/sales',
    [
        param('id').isMongoId().withMessage('Invalid customer ID'),
        query('startDate').optional().isISO8601().toDate(),
        query('endDate').optional().isISO8601().toDate(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('skip').optional().isInt({ min: 0 }).toInt()
    ],
    validate,
    customerController.getCustomerSales
);

/**
 * GET /api/customers/:id/dues
 * Get customer due amount
 */
router.get(
    '/:id/dues',
    param('id').isMongoId().withMessage('Invalid customer ID'),
    validate,
    customerController.getCustomerDues
);

// Admin-only routes below
router.use(adminOnly);

/**
 * POST /api/customers
 * Create new customer
 */
router.post(
    '/',
    [
        body('customerName')
            .trim()
            .notEmpty().withMessage('Customer name is required')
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
    customerController.createCustomer
);

/**
 * PUT /api/customers/:id
 * Update customer
 */
router.put(
    '/:id',
    [
        param('id').isMongoId().withMessage('Invalid customer ID'),
        body('customerName').optional().trim().isLength({ max: 200 }),
        body('phone').optional().trim().isLength({ max: 20 }),
        body('email').optional().isEmail()
    ],
    validate,
    customerController.updateCustomer
);

/**
 * PATCH /api/customers/:id/disable
 * Disable customer
 */
router.patch(
    '/:id/disable',
    param('id').isMongoId().withMessage('Invalid customer ID'),
    validate,
    customerController.disableCustomer
);

module.exports = router;
