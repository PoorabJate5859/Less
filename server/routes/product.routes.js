/**
 * Product Routes (Item)
 * Product management endpoints.
 * 
 * CRITICAL RULES:
 * - Product is a LOGICAL GROUP only
 * - Product has NO barcode (barcode is at COLOR level)
 * - categoryId is REQUIRED for create
 * - itemCode is IMMUTABLE after creation
 */

const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const { authenticate, adminOnly, validate } = require('../middleware');
const { body, param, query } = require('express-validator');

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/products
 * List all products with optional filters
 */
router.get(
    '/',
    [
        query('categoryId').optional().isMongoId().withMessage('Invalid category ID'),
        query('search').optional().trim(),
        query('includeInactive').optional().isBoolean(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('skip').optional().isInt({ min: 0 }).toInt()
    ],
    validate,
    productController.getProducts
);

/**
 * GET /api/products/:id
 * Get product details with colors
 */
router.get(
    '/:id',
    param('id').isMongoId().withMessage('Invalid product ID'),
    validate,
    productController.getProductById
);

// Admin-only routes below
router.use(adminOnly);

/**
 * POST /api/products
 * Create new product
 */
router.post(
    '/',
    [
        body('itemCode')
            .trim()
            .notEmpty().withMessage('Item code is required')
            .isLength({ max: 50 }).withMessage('Item code too long')
            .matches(/^[A-Za-z0-9_-]+$/).withMessage('Item code can only contain letters, numbers, underscores, hyphens'),
        body('itemName')
            .trim()
            .notEmpty().withMessage('Item name is required')
            .isLength({ max: 200 }).withMessage('Item name too long'),
        body('categoryId')
            .notEmpty().withMessage('Category is required')
            .isMongoId().withMessage('Invalid category ID'),
        body('basePrice')
            .notEmpty().withMessage('Base price is required')
            .isFloat({ min: 0 }).withMessage('Base price must be a positive number'),
        body('costPrice')
            .optional()
            .isFloat({ min: 0 }).withMessage('Cost price must be a positive number'),
        body('hsnCode')
            .optional()
            .trim()
            .isLength({ max: 20 }).withMessage('HSN code too long'),
        body('unit')
            .optional()
            .trim()
            .isLength({ max: 20 }).withMessage('Unit too long'),
        body('description')
            .optional()
            .trim()
            .isLength({ max: 1000 }).withMessage('Description too long')
    ],
    validate,
    productController.createProduct
);

/**
 * PUT /api/products/:id
 * Update product (itemCode is IMMUTABLE)
 */
router.put(
    '/:id',
    [
        param('id').isMongoId().withMessage('Invalid product ID'),
        body('itemName')
            .optional()
            .trim()
            .notEmpty().withMessage('Item name cannot be empty')
            .isLength({ max: 200 }).withMessage('Item name too long'),
        body('categoryId')
            .optional()
            .isMongoId().withMessage('Invalid category ID'),
        body('basePrice')
            .optional()
            .isFloat({ min: 0 }).withMessage('Base price must be a positive number'),
        body('costPrice')
            .optional()
            .isFloat({ min: 0 }).withMessage('Cost price must be a positive number'),
        body('hsnCode')
            .optional()
            .trim(),
        body('unit')
            .optional()
            .trim(),
        body('description')
            .optional()
            .trim()
    ],
    validate,
    productController.updateProduct
);

/**
 * PATCH /api/products/:id/disable
 * Soft disable product
 */
router.patch(
    '/:id/disable',
    param('id').isMongoId().withMessage('Invalid product ID'),
    validate,
    productController.disableProduct
);

/**
 * PATCH /api/products/:id/enable
 * Re-enable product
 */
router.patch(
    '/:id/enable',
    param('id').isMongoId().withMessage('Invalid product ID'),
    validate,
    productController.enableProduct
);

module.exports = router;
