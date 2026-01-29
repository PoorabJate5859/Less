/**
 * Category Routes
 * Admin-only category management endpoints.
 * 
 * CATEGORY RULES:
 * - Classification only - NO barcode, NO stock, NO ledger
 * - Soft-disable only, no hard delete
 */

const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/category.controller');
const { authenticate, adminOnly, validate } = require('../middleware');
const { body, param, query } = require('express-validator');

// GET /api/categories - List categories (Authenticated)
router.get(
    '/',
    authenticate,
    [
        query('includeInactive').optional().isBoolean()
    ],
    validate,
    categoryController.getCategories
);

// All modification routes require Admin role
router.use(authenticate);
router.use(adminOnly);

/**
 * POST /api/categories
 * Add new category
 */
router.post(
    '/',
    [
        body('categoryName')
            .trim()
            .notEmpty().withMessage('Category name is required')
            .isLength({ min: 2, max: 100 }).withMessage('Category name must be 2-100 characters'),
        body('description')
            .optional()
            .trim()
            .isLength({ max: 500 }).withMessage('Description too long')
    ],
    validate,
    categoryController.createCategory
);

/**
 * GET /api/categories/:id
 * Get category details
 */
router.get(
    '/:id',
    param('id').isMongoId().withMessage('Invalid category ID'),
    validate,
    categoryController.getCategoryById
);

/**
 * PUT /api/categories/:id
 * Update category
 */
router.put(
    '/:id',
    [
        param('id').isMongoId().withMessage('Invalid category ID'),
        body('categoryName')
            .optional()
            .trim()
            .isLength({ min: 2, max: 100 }).withMessage('Category name must be 2-100 characters'),
        body('description')
            .optional()
            .trim()
            .isLength({ max: 500 }).withMessage('Description too long')
    ],
    validate,
    categoryController.updateCategory
);

/**
 * PATCH /api/categories/:id/disable
 * Soft disable category
 */
router.patch(
    '/:id/disable',
    param('id').isMongoId().withMessage('Invalid category ID'),
    validate,
    categoryController.disableCategory
);

/**
 * PATCH /api/categories/:id/enable
 * Re-enable category
 */
router.patch(
    '/:id/enable',
    param('id').isMongoId().withMessage('Invalid category ID'),
    validate,
    categoryController.enableCategory
);

module.exports = router;
