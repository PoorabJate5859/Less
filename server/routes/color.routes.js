/**
 * Color Routes
 * Color management endpoints (nested under products + standalone).
 * 
 * CRITICAL RULES:
 * - Color is the SELLABLE UNIT
 * - Barcode exists ONLY at Color level (1:1)
 * - Barcode value is NEVER exposed
 */

const express = require('express');
const router = express.Router({ mergeParams: true }); // For nested routes
const colorController = require('../controllers/color.controller');
const { authenticate, adminOnly, validate } = require('../middleware');
const { body, param, query } = require('express-validator');

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/products/:productId/colors
 * List colors for a product
 */
router.get(
    '/',
    [
        param('productId').isMongoId().withMessage('Invalid product ID'),
        query('includeInactive').optional().isBoolean()
    ],
    validate,
    colorController.getColorsByProduct
);

/**
 * GET /api/colors/:id
 * Get color details (standalone route)
 */
router.get(
    '/:id',
    param('id').isMongoId().withMessage('Invalid color ID'),
    validate,
    colorController.getColorById
);

// Admin-only routes below
router.use(adminOnly);

/**
 * POST /api/products/:productId/colors
 * Add new color to product (with barcode generation)
 */
router.post(
    '/',
    [
        param('productId').isMongoId().withMessage('Invalid product ID'),
        body('colorName')
            .trim()
            .notEmpty().withMessage('Color name is required')
            .isLength({ min: 1, max: 100 }).withMessage('Color name must be 1-100 characters'),
        body('colorCode')
            .optional()
            .trim()
            .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/).withMessage('Invalid hex color code'),
        body('priceModifier')
            .optional()
            .isFloat().withMessage('Price modifier must be a number')
    ],
    validate,
    colorController.createColor
);

/**
 * PUT /api/colors/:id
 * Update color (barcode remains unchanged)
 */
router.put(
    '/:id',
    [
        param('id').isMongoId().withMessage('Invalid color ID'),
        body('colorName')
            .optional()
            .trim()
            .isLength({ min: 1, max: 100 }).withMessage('Color name must be 1-100 characters'),
        body('colorCode')
            .optional()
            .trim(),
        body('priceModifier')
            .optional()
            .isFloat().withMessage('Price modifier must be a number')
    ],
    validate,
    colorController.updateColor
);

/**
 * PATCH /api/colors/:id/disable
 * Soft disable color
 */
router.patch(
    '/:id/disable',
    param('id').isMongoId().withMessage('Invalid color ID'),
    validate,
    colorController.disableColor
);

/**
 * PATCH /api/colors/:id/enable
 * Re-enable color
 */
router.patch(
    '/:id/enable',
    param('id').isMongoId().withMessage('Invalid color ID'),
    validate,
    colorController.enableColor
);

module.exports = router;
