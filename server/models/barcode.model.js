/**
 * Barcode Model
 * One barcode per color. Central to the entire system.
 * 
 * IMMUTABLE CORE RULES:
 * - Barcode exists ONLY at COLOR level
 * - Product/Item NEVER has a barcode
 * - One Color = One Barcode (1:1)
 * - All stock operations are barcode-driven
 * - Barcode value is internal, hidden, immutable
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const barcodeSchema = new Schema({
    colorId: {
        type: Schema.Types.ObjectId,
        ref: 'Color',
        required: [true, 'Color ID is required'],
        unique: true,  // One-to-one with color
        index: true
    },
    barcodeValue: {
        type: String,
        required: [true, 'Barcode value is required'],
        unique: true,
        index: true
        // Internal barcode string - HIDDEN from users (only image shown)
        // IMMUTABLE once generated
    },
    barcodeFormat: {
        type: String,
        default: 'CODE128',  // Scanner-compatible format
        enum: ['CODE128', 'EAN13', 'EAN8', 'UPC', 'CODE39']
    },
    generatedAt: {
        type: Date,
        default: Date.now
    },
    printCount: {
        type: Number,
        default: 0  // Number of times printed
    },
    lastPrintedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

// Business Rules:
// - Barcode is auto-generated when color is created
// - Barcode value is NEVER displayed to users (only image)
// - Barcode format should be scanner-compatible (CODE128 recommended)
// - Barcode is IMMUTABLE once generated - cannot be changed
// - All stock operations MUST reference barcode

module.exports = mongoose.model('Barcode', barcodeSchema);
