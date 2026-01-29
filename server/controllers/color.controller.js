/**
 * Color Controller
 * Color CRUD operations with barcode generation.
 * 
 * CRITICAL RULES:
 * - Color is the SELLABLE UNIT
 * - Barcode exists ONLY at Color level (1:1 mapping)
 * - Barcode is generated on Color creation via BarcodeService
 * - Barcode value is NEVER exposed (only reference/image)
 * - No stock operations here
 */

const Color = require('../models/color.model');
const Item = require('../models/item.model');
const Barcode = require('../models/barcode.model');
const { BarcodeService } = require('../services');
const { logActivity } = require('../middleware');

/**
 * GET /api/products/:productId/colors
 * List all colors for a product.
 */
const getColorsByProduct = async (req, res, next) => {
    try {
        const { productId } = req.params;
        const { includeInactive } = req.query;

        // Validate product exists
        const product = await Item.findById(productId);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        const query = { itemId: productId };
        if (includeInactive !== 'true') {
            query.isActive = true;
        }

        const colors = await Color.find(query).sort({ colorName: 1 });

        // Get barcodes for each color (but NOT the raw value)
        const colorsWithBarcode = await Promise.all(
            colors.map(async (color) => {
                const barcode = await Barcode.findOne({ colorId: color._id });
                return {
                    ...color.toObject(),
                    barcodeId: barcode?._id || null,
                    hasBarcde: !!barcode
                    // NOTE: barcodeValue is NOT exposed
                };
            })
        );

        res.json({
            success: true,
            data: colorsWithBarcode
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/products/:productId/colors
 * Add new color to product (with barcode generation).
 */
const createColor = async (req, res, next) => {
    try {
        const { productId } = req.params;
        const { colorName, colorCode, priceModifier } = req.body;

        // Validate product exists
        const product = await Item.findById(productId);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Check for duplicate color name under same product
        const existingColor = await Color.findOne({
            itemId: productId,
            colorName: { $regex: new RegExp(`^${colorName}$`, 'i') }
        });

        if (existingColor) {
            return res.status(400).json({
                success: false,
                message: 'Color with this name already exists for this product'
            });
        }

        // Create color
        const color = new Color({
            itemId: productId,
            colorName,
            colorCode: colorCode || null,
            priceModifier: priceModifier || 0,
            isActive: true
        });

        await color.save();

        // Generate barcode for this color (1:1 mapping)
        const barcode = await BarcodeService.createBarcodeForColor(color._id);

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'CREATE_COLOR',
            entityType: 'Color',
            entityId: color._id,
            newValue: {
                colorName,
                productId,
                productName: product.itemName,
                barcodeId: barcode._id
            },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.status(201).json({
            success: true,
            message: 'Color created with barcode',
            data: {
                ...color.toObject(),
                barcodeId: barcode._id
                // NOTE: barcodeValue is NOT exposed
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/colors/:id
 * Get color details with barcode reference.
 */
const getColorById = async (req, res, next) => {
    try {
        const color = await Color.findById(req.params.id)
            .populate('itemId', 'itemCode itemName basePrice categoryId');

        if (!color) {
            return res.status(404).json({
                success: false,
                message: 'Color not found'
            });
        }

        // Get barcode reference (NOT raw value)
        const barcode = await Barcode.findOne({ colorId: color._id });

        res.json({
            success: true,
            data: {
                ...color.toObject(),
                barcodeId: barcode?._id || null,
                barcodeFormat: barcode?.barcodeFormat || null,
                printCount: barcode?.printCount || 0,
                lastPrintedAt: barcode?.lastPrintedAt || null
                // NOTE: barcodeValue is NOT exposed
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /api/colors/:id
 * Update color (barcode remains unchanged).
 */
const updateColor = async (req, res, next) => {
    try {
        const { colorName, colorCode, priceModifier } = req.body;

        const color = await Color.findById(req.params.id);

        if (!color) {
            return res.status(404).json({
                success: false,
                message: 'Color not found'
            });
        }

        // Check for duplicate color name if changing
        if (colorName && colorName.toLowerCase() !== color.colorName.toLowerCase()) {
            const existingColor = await Color.findOne({
                itemId: color.itemId,
                colorName: { $regex: new RegExp(`^${colorName}$`, 'i') },
                _id: { $ne: color._id }
            });

            if (existingColor) {
                return res.status(400).json({
                    success: false,
                    message: 'Color with this name already exists for this product'
                });
            }
        }

        const previousValue = { colorName: color.colorName };

        // Update fields (barcode is IMMUTABLE)
        if (colorName) color.colorName = colorName;
        if (colorCode !== undefined) color.colorCode = colorCode;
        if (priceModifier !== undefined) color.priceModifier = priceModifier;

        await color.save();

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'UPDATE_COLOR',
            entityType: 'Color',
            entityId: color._id,
            previousValue,
            newValue: { colorName: color.colorName },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: 'Color updated successfully',
            data: color
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PATCH /api/colors/:id/disable
 * Soft disable color.
 */
const disableColor = async (req, res, next) => {
    try {
        const color = await Color.findById(req.params.id);

        if (!color) {
            return res.status(404).json({
                success: false,
                message: 'Color not found'
            });
        }

        color.isActive = false;
        await color.save();

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'DISABLE_COLOR',
            entityType: 'Color',
            entityId: color._id,
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: 'Color disabled successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PATCH /api/colors/:id/enable
 * Re-enable color.
 */
const enableColor = async (req, res, next) => {
    try {
        const color = await Color.findByIdAndUpdate(
            req.params.id,
            { isActive: true },
            { new: true }
        );

        if (!color) {
            return res.status(404).json({
                success: false,
                message: 'Color not found'
            });
        }

        res.json({
            success: true,
            message: 'Color enabled successfully',
            data: color
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getColorsByProduct,
    createColor,
    getColorById,
    updateColor,
    disableColor,
    enableColor
};
