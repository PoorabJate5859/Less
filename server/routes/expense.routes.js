/**
 * Expense Routes
 * Expense management endpoints.
 * 
 * CRITICAL RULES:
 * - Expense NEVER affects stock
 * - Expense NEVER uses barcodeId
 * - Pure financial tracking
 */

const express = require('express');
const router = express.Router();
const expenseController = require('../controllers/expense.controller');
const { authenticate, adminOnly, validate } = require('../middleware');
const { body, param, query } = require('express-validator');

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/expenses
 * List expenses
 */
router.get(
    '/',
    [
        query('warehouseId').optional().isMongoId().withMessage('Invalid warehouse ID'),
        query('expenseCategory').optional().trim(),
        query('status').optional().isIn(['ACTIVE', 'CANCELLED']),
        query('startDate').optional().isISO8601().toDate(),
        query('endDate').optional().isISO8601().toDate(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('skip').optional().isInt({ min: 0 }).toInt()
    ],
    validate,
    expenseController.getExpenses
);

/**
 * GET /api/expenses/summary
 * Get expense summary by category
 */
router.get(
    '/summary',
    [
        query('warehouseId').optional().isMongoId().withMessage('Invalid warehouse ID'),
        query('startDate').optional().isISO8601().toDate(),
        query('endDate').optional().isISO8601().toDate()
    ],
    validate,
    expenseController.getExpenseSummary
);

/**
 * GET /api/expenses/:id
 * Get expense by ID
 */
router.get(
    '/:id',
    param('id').isMongoId().withMessage('Invalid expense ID'),
    validate,
    expenseController.getExpenseById
);

/**
 * POST /api/expenses
 * Create new expense
 */
router.post(
    '/',
    [
        body('expenseCategory')
            .trim()
            .notEmpty().withMessage('Expense category is required')
            .isLength({ max: 100 }).withMessage('Category too long'),
        body('description')
            .trim()
            .notEmpty().withMessage('Description is required')
            .isLength({ max: 500 }).withMessage('Description too long'),
        body('amount')
            .notEmpty().withMessage('Amount is required')
            .isFloat({ min: 0.01 }).withMessage('Amount must be positive'),
        body('expenseDate')
            .optional()
            .isISO8601().toDate(),
        body('paymentMethod')
            .optional()
            .isIn(['CASH', 'BANK', 'UPI', 'CARD']).withMessage('Invalid payment method'),
        body('vendorName')
            .optional()
            .trim()
            .isLength({ max: 200 }),
        body('receiptNumber')
            .optional()
            .trim()
            .isLength({ max: 100 }),
        body('warehouseId')
            .optional()
            .isMongoId().withMessage('Invalid warehouse ID'),
        body('notes')
            .optional()
            .trim()
            .isLength({ max: 500 })
    ],
    validate,
    expenseController.createExpense
);

/**
 * PUT /api/expenses/:id
 * Update expense
 */
router.put(
    '/:id',
    [
        param('id').isMongoId().withMessage('Invalid expense ID'),
        body('expenseCategory')
            .optional()
            .trim()
            .isLength({ max: 100 }),
        body('description')
            .optional()
            .trim()
            .isLength({ max: 500 }),
        body('amount')
            .optional()
            .isFloat({ min: 0.01 }).withMessage('Amount must be positive'),
        body('expenseDate')
            .optional()
            .isISO8601().toDate(),
        body('paymentMethod')
            .optional()
            .isIn(['CASH', 'BANK', 'UPI', 'CARD'])
    ],
    validate,
    expenseController.updateExpense
);

/**
 * DELETE /api/expenses/:id
 * Cancel expense (soft delete)
 */
router.delete(
    '/:id',
    param('id').isMongoId().withMessage('Invalid expense ID'),
    validate,
    expenseController.deleteExpense
);

/**
 * POST /api/expenses/:id/print
 * Get print payload for expense
 */
router.post(
    '/:id/print',
    param('id').isMongoId().withMessage('Invalid expense ID'),
    validate,
    expenseController.printExpense
);

module.exports = router;
