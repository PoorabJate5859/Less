/**
 * Barcode Service
 * Handles barcode generation for colors.
 * 
 * IMMUTABLE RULES:
 * - Barcode exists ONLY at COLOR level
 * - One Color = One Barcode (1:1)
 * - Barcode value is internal, hidden, IMMUTABLE once generated
 */

const Barcode = require('../models/barcode.model');
const barcodeConfig = require('../config/barcode.config');

class BarcodeService {
    /**
     * Generate a unique barcode value.
     * Format: PREFIX + TIMESTAMP + RANDOM
     * @returns {string} Unique barcode value
     */
    static generateBarcodeValue() {
        const prefix = barcodeConfig.generation.prefix;
        const timestamp = Date.now().toString(36).toUpperCase();
        const random = Math.random().toString(36).substring(2, 8).toUpperCase();
        return `${prefix}${timestamp}${random}`;
    }

    /**
     * Create barcode for a color.
     * Called automatically when a new color is created.
     * @param {ObjectId} colorId - The color's ObjectId
     * @param {string} format - Barcode format (default: CODE128)
     * @returns {Promise<Barcode>} Created barcode document
     */
    static async createBarcodeForColor(colorId, format = barcodeConfig.defaultFormat) {
        // Check if barcode already exists for this color (1:1 relationship)
        const existingBarcode = await Barcode.findOne({ colorId });
        if (existingBarcode) {
            throw new Error('Barcode already exists for this color. One Color = One Barcode.');
        }

        // Generate unique barcode value
        let barcodeValue;
        let isUnique = false;
        let attempts = 0;
        const maxAttempts = 10;

        while (!isUnique && attempts < maxAttempts) {
            barcodeValue = this.generateBarcodeValue();
            const existing = await Barcode.findOne({ barcodeValue });
            if (!existing) {
                isUnique = true;
            }
            attempts++;
        }

        if (!isUnique) {
            throw new Error('Failed to generate unique barcode after maximum attempts');
        }

        // Create barcode
        const barcode = new Barcode({
            colorId,
            barcodeValue,
            barcodeFormat: format,
            generatedAt: new Date(),
            printCount: 0
        });

        return await barcode.save();
    }

    /**
     * Get barcode by color ID.
     * @param {ObjectId} colorId - The color's ObjectId
     * @returns {Promise<Barcode|null>} Barcode document or null
     */
    static async getBarcodeByColorId(colorId) {
        return await Barcode.findOne({ colorId });
    }

    /**
     * Get barcode by barcode value.
     * @param {string} barcodeValue - The barcode value string
     * @returns {Promise<Barcode|null>} Barcode document or null
     */
    static async getBarcodeByValue(barcodeValue) {
        return await Barcode.findOne({ barcodeValue });
    }

    /**
     * Look up barcode with full item/color details.
     * Used during billing when scanning.
     * @param {string} barcodeValue - The scanned barcode value
     * @returns {Promise<Object|null>} Full details or null
     */
    static async lookupBarcode(barcodeValue) {
        const barcode = await Barcode.findOne({ barcodeValue })
            .populate({
                path: 'colorId',
                populate: {
                    path: 'itemId',
                    populate: {
                        path: 'categoryId'
                    }
                }
            });

        if (!barcode || !barcode.colorId) {
            return null;
        }

        const color = barcode.colorId;
        const item = color.itemId;

        return {
            barcodeId: barcode._id,
            barcodeValue: barcode.barcodeValue,
            colorId: color._id,
            colorName: color.colorName,
            colorCode: color.colorCode,
            itemId: item._id,
            itemCode: item.itemCode,
            itemName: item.itemName,
            categoryId: item.categoryId?._id,
            categoryName: item.categoryId?.categoryName,
            basePrice: item.basePrice,
            priceModifier: color.priceModifier,
            finalPrice: item.basePrice + color.priceModifier,
            isActive: item.isActive && color.isActive
        };
    }

    /**
     * Record a print action for barcode.
     * @param {ObjectId} barcodeId - The barcode's ObjectId
     * @returns {Promise<Barcode>} Updated barcode
     */
    static async recordPrint(barcodeId) {
        return await Barcode.findByIdAndUpdate(
            barcodeId,
            {
                $inc: { printCount: 1 },
                lastPrintedAt: new Date()
            },
            { new: true }
        );
    }
}

module.exports = BarcodeService;
