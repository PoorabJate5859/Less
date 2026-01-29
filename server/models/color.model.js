/**
 * Color Model
 * Color variants for each item.
 * 
 * CRITICAL: Barcode is generated at COLOR level (1:1 relationship).
 * This is the IMMUTABLE core of the inventory system.
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const colorSchema = new Schema({
    itemId: {
        type: Schema.Types.ObjectId,
        ref: 'Item',
        required: [true, 'Item ID is required'],
        index: true
    },
    colorName: {
        type: String,
        required: [true, 'Color name is required'],
        trim: true
    },
    colorCode: {
        type: String,
        trim: true,
        default: null  // Hex code for UI display (e.g., "#FF0000")
    },
    priceModifier: {
        type: mongoose.Types.Decimal128,
        default: 0,  // Price adjustment from base price
        get: v => parseFloat(v.toString())
    },
    isActive: {
        type: Boolean,
        default: true  // Soft disable flag
    }
}, {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true }
});

// Compound Unique Index: No duplicate color names per item
colorSchema.index({ itemId: 1, colorName: 1 }, { unique: true });
colorSchema.index({ isActive: 1 });

// Business Rules:
// - Each color belongs to exactly one item
// - Color can have price modifier (e.g., premium color costs extra)
// - Disabled colors do not appear in billing
// - One Color = One Barcode (1:1 mapping, enforced in Barcode model)

module.exports = mongoose.model('Color', colorSchema);
