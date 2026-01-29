/**
 * Barcode Controller
 * READ / UTILITY operations only.
 * 
 * CRITICAL RULES:
 * - NO barcode creation (done via Color creation)
 * - NO barcode mutation
 * - barcodeValue is NEVER exposed
 * - Use BarcodeService only
 */

const { BarcodeService } = require('../services');
const Barcode = require('../models/barcode.model');
const Color = require('../models/color.model');
const { logActivity } = require('../middleware');

/**
 * GET /api/barcodes/lookup/:barcodeId
 * Get barcode metadata by ID (no raw value).
 */
const getBarcodeById = async (req, res, next) => {
    try {
        const barcode = await Barcode.findById(req.params.barcodeId)
            .populate({
                path: 'colorId',
                populate: {
                    path: 'itemId',
                    select: 'itemCode itemName basePrice categoryId'
                }
            });

        if (!barcode) {
            return res.status(404).json({
                success: false,
                message: 'Barcode not found'
            });
        }

        const color = barcode.colorId;
        const item = color?.itemId;

        res.json({
            success: true,
            data: {
                barcodeId: barcode._id,
                barcodeFormat: barcode.barcodeFormat,
                generatedAt: barcode.generatedAt,
                printCount: barcode.printCount,
                lastPrintedAt: barcode.lastPrintedAt,
                // Color info
                colorId: color?._id,
                colorName: color?.colorName,
                colorCode: color?.colorCode,
                priceModifier: color?.priceModifier,
                // Item info
                itemId: item?._id,
                itemCode: item?.itemCode,
                itemName: item?.itemName,
                basePrice: item?.basePrice,
                finalPrice: (item?.basePrice || 0) + (color?.priceModifier || 0)
                // NOTE: barcodeValue is NEVER exposed
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/barcodes/by-color/:colorId
 * Get barcode for a specific color.
 */
const getBarcodeByColor = async (req, res, next) => {
    try {
        const { colorId } = req.params;

        const barcode = await BarcodeService.getBarcodeByColorId(colorId);

        if (!barcode) {
            return res.status(404).json({
                success: false,
                message: 'Barcode not found for this color'
            });
        }

        // Get color details
        const color = await Color.findById(colorId)
            .populate('itemId', 'itemCode itemName basePrice');

        res.json({
            success: true,
            data: {
                barcodeId: barcode._id,
                barcodeFormat: barcode.barcodeFormat,
                generatedAt: barcode.generatedAt,
                printCount: barcode.printCount,
                lastPrintedAt: barcode.lastPrintedAt,
                colorId: color?._id,
                colorName: color?.colorName,
                itemName: color?.itemId?.itemName,
                itemCode: color?.itemId?.itemCode
                // NOTE: barcodeValue is NEVER exposed
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/barcodes/scan/:barcodeValue
 * Lookup barcode by scanned value (for billing).
 * This is the ONLY endpoint that uses barcodeValue internally.
 */
const scanBarcode = async (req, res, next) => {
    try {
        const { barcodeValue } = req.params;

        const result = await BarcodeService.lookupBarcode(barcodeValue);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Barcode not found'
            });
        }

        if (!result.isActive) {
            return res.status(400).json({
                success: false,
                message: 'Product or color is inactive'
            });
        }

        // Return details for billing (NO barcodeValue in response)
        res.json({
            success: true,
            data: {
                barcodeId: result.barcodeId,
                colorId: result.colorId,
                colorName: result.colorName,
                itemId: result.itemId,
                itemCode: result.itemCode,
                itemName: result.itemName,
                categoryId: result.categoryId,
                categoryName: result.categoryName,
                basePrice: result.basePrice,
                priceModifier: result.priceModifier,
                finalPrice: result.finalPrice
                // NOTE: barcodeValue is NOT returned
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/barcodes/:barcodeId/print
 * Record print action (increments printCount).
 */
const printBarcode = async (req, res, next) => {
    try {
        const { barcodeId } = req.params;
        const { copies = 1 } = req.body;

        const barcode = await Barcode.findById(barcodeId)
            .populate({
                path: 'colorId',
                populate: { path: 'itemId', select: 'itemName' }
            });

        if (!barcode) {
            return res.status(404).json({
                success: false,
                message: 'Barcode not found'
            });
        }

        // Record print
        const updatedBarcode = await BarcodeService.recordPrint(barcodeId);

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'PRINT_BARCODE',
            entityType: 'Barcode',
            entityId: barcodeId,
            newValue: { copies, newPrintCount: updatedBarcode.printCount },
            ipAddress: req.clientInfo?.ipAddress
        });

        // Return print payload (for label printer)
        res.json({
            success: true,
            message: 'Print recorded successfully',
            data: {
                barcodeId: updatedBarcode._id,
                barcodeFormat: updatedBarcode.barcodeFormat,
                printCount: updatedBarcode.printCount,
                lastPrintedAt: updatedBarcode.lastPrintedAt,
                // Label content
                label: {
                    itemName: barcode.colorId?.itemId?.itemName,
                    colorName: barcode.colorId?.colorName
                }
                // NOTE: barcodeValue sent separately via secure channel if needed
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/barcodes
 * List all barcodes (Admin diagnostics).
 */
const listBarcodes = async (req, res, next) => {
    try {
        const { limit = 50, skip = 0 } = req.query;

        const barcodes = await Barcode.find()
            .sort({ generatedAt: -1 })
            .skip(parseInt(skip))
            .limit(parseInt(limit))
            .populate({
                path: 'colorId',
                select: 'colorName itemId',
                populate: { path: 'itemId', select: 'itemCode itemName' }
            });

        const total = await Barcode.countDocuments();

        // Map without exposing barcodeValue
        const data = barcodes.map(b => ({
            barcodeId: b._id,
            barcodeFormat: b.barcodeFormat,
            generatedAt: b.generatedAt,
            printCount: b.printCount,
            lastPrintedAt: b.lastPrintedAt,
            colorId: b.colorId?._id,
            colorName: b.colorId?.colorName,
            itemCode: b.colorId?.itemId?.itemCode,
            itemName: b.colorId?.itemId?.itemName
            // NOTE: barcodeValue is NEVER exposed
        }));

        res.json({
            success: true,
            data,
            pagination: { total, limit: parseInt(limit), skip: parseInt(skip) }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getBarcodeById,
    getBarcodeByColor,
    scanBarcode,
    printBarcode,
    listBarcodes
};
