/**
 * Validation Middleware
 * Request validation using express-validator.
 */

const { validationResult } = require('express-validator');

/**
 * Handle validation errors.
 * Returns 400 with validation errors if any.
 */
const validate = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array().map(err => ({
                field: err.path,
                message: err.msg
            }))
        });
    }

    next();
};

/**
 * Common validation chains.
 */
const { body, param, query } = require('express-validator');

const validations = {
    // ObjectId validation
    objectId: (field, location = 'param') => {
        const chain = location === 'param' ? param(field) :
            location === 'body' ? body(field) : query(field);
        return chain
            .notEmpty().withMessage(`${field} is required`)
            .isMongoId().withMessage(`${field} must be a valid ID`);
    },

    // Pagination
    pagination: [
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('skip').optional().isInt({ min: 0 }).toInt()
    ],

    // Date range
    dateRange: [
        query('startDate').optional().isISO8601().toDate(),
        query('endDate').optional().isISO8601().toDate()
    ],

    // Login
    login: [
        body('username')
            .trim()
            .notEmpty().withMessage('Username is required')
            .isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
        body('password')
            .notEmpty().withMessage('Password is required')
            .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    ],

    // Create user
    createUser: [
        body('username')
            .trim()
            .notEmpty().withMessage('Username is required')
            .isLength({ min: 3, max: 50 }).withMessage('Username must be 3-50 characters')
            .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username can only contain letters, numbers, and underscores'),
        body('password')
            .notEmpty().withMessage('Password is required')
            .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
        body('fullName')
            .trim()
            .notEmpty().withMessage('Full name is required'),
        body('role')
            .notEmpty().withMessage('Role is required')
            .isIn(['admin', 'staff']).withMessage('Role must be admin or staff')
    ],

    // Create item
    createItem: [
        body('itemCode')
            .trim()
            .notEmpty().withMessage('Item code is required')
            .isLength({ max: 50 }).withMessage('Item code too long'),
        body('itemName')
            .trim()
            .notEmpty().withMessage('Item name is required'),
        body('categoryId')
            .notEmpty().withMessage('Category is required')
            .isMongoId().withMessage('Invalid category ID'),
        body('basePrice')
            .notEmpty().withMessage('Base price is required')
            .isFloat({ min: 0 }).withMessage('Base price must be a positive number')
    ],

    // Create color
    createColor: [
        body('itemId')
            .notEmpty().withMessage('Item ID is required')
            .isMongoId().withMessage('Invalid item ID'),
        body('colorName')
            .trim()
            .notEmpty().withMessage('Color name is required')
    ],

    // Sales bill
    createSale: [
        body('warehouseId')
            .notEmpty().withMessage('Warehouse is required')
            .isMongoId().withMessage('Invalid warehouse ID'),
        body('items')
            .isArray({ min: 1 }).withMessage('At least one item is required'),
        body('items.*.barcodeId')
            .notEmpty().withMessage('Barcode is required for each item')
            .isMongoId().withMessage('Invalid barcode ID'),
        body('items.*.quantity')
            .isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
        body('items.*.unitPrice')
            .isFloat({ min: 0 }).withMessage('Unit price must be a positive number')
    ],

    // Sales return
    createSalesReturn: [
        body('originalInvoiceId')
            .notEmpty().withMessage('Original invoice is required')
            .isMongoId().withMessage('Invalid invoice ID'),
        body('updateStock')
            .isBoolean().withMessage('updateStock must be true or false'),
        body('items')
            .isArray({ min: 1 }).withMessage('At least one item is required'),
        body('items.*.barcodeId')
            .notEmpty().withMessage('Barcode is required')
            .isMongoId().withMessage('Invalid barcode ID'),
        body('items.*.returnQty')
            .isInt({ min: 1 }).withMessage('Return quantity must be at least 1')
    ]
};

module.exports = {
    validate,
    validations
};
