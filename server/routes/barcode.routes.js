/**
 * Barcode Routes
 * READ / UTILITY endpoints only.
 * 
 * CRITICAL RULES:
 * - NO barcode creation (done via Color creation)
 * - barcodeValue is NEVER exposed in responses
 */

const express = require('express');
const router = express.Router();
const barcodeController = require('../controllers/barcode.controller');
const { authenticate, adminOnly, validate } = require('../middleware');
const { param, query, body } = require('express-validator');

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/barcodes
 * List all barcodes (Admin diagnostics)
 */
router.get(
    '/',
    adminOnly,
    [
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('skip').optional().isInt({ min: 0 }).toInt()
    ],
    validate,
    barcodeController.listBarcodes
);

/**
 * GET /api/barcodes/lookup/:barcodeId
 * Get barcode metadata by ID
 */
router.get(
    '/lookup/:barcodeId',
    param('barcodeId').isMongoId().withMessage('Invalid barcode ID'),
    validate,
    barcodeController.getBarcodeById
);

/**
 * GET /api/barcodes/by-color/:colorId
 * Get barcode for a specific color
 */
router.get(
    '/by-color/:colorId',
    param('colorId').isMongoId().withMessage('Invalid color ID'),
    validate,
    barcodeController.getBarcodeByColor
);

/**
 * GET /api/barcodes/scan/:barcodeValue
 * Scan barcode for billing lookup
 * NOTE: This accepts barcodeValue but NEVER returns it
 */
router.get(
    '/scan/:barcodeValue',
    param('barcodeValue').notEmpty().withMessage('Barcode value is required'),
    validate,
    barcodeController.scanBarcode
);

/**
 * POST /api/barcodes/:barcodeId/print
 * Record print action (increments printCount)
 */
router.post(
    '/:barcodeId/print',
    [
        param('barcodeId').isMongoId().withMessage('Invalid barcode ID'),
        body('copies').optional().isInt({ min: 1, max: 100 }).withMessage('Copies must be 1-100')
    ],
    validate,
    barcodeController.printBarcode
);

module.exports = router;
