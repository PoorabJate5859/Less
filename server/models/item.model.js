/**
 * Item Model
 * Master catalog of all products (Items).
 * 
 * IMPORTANT: Item is a logical grouping entity.
 * Sellable unit is COLOR (via Barcode).
 * Item NEVER has a barcode - barcode exists ONLY at COLOR level.
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const itemSchema = new Schema({
    itemCode: {
        type: String,
        required: [true, 'Item code is required'],
        unique: true,
        trim: true,
        uppercase: true,
        index: true
        // IMMUTABLE after creation - enforced at service layer
    },
    itemName: {
        type: String,
        required: [true, 'Item name is required'],
        trim: true
    },
    categoryId: {
        type: Schema.Types.ObjectId,
        ref: 'Category',
        required: [true, 'Category is mandatory']  // MANDATORY per implementation plan
    },
    basePrice: {
        type: mongoose.Types.Decimal128,
        required: [true, 'Base price is required'],
        min: [0, 'Base price cannot be negative'],
        get: v => parseFloat(v.toString())
    },
    costPrice: {
        type: mongoose.Types.Decimal128,
        default: 0,
        get: v => parseFloat(v.toString())
    },
    hsnCode: {
        type: String,
        trim: true,
        default: null
    },
    unit: {
        type: String,
        default: 'pcs',
        trim: true
    },
    description: {
        type: String,
        trim: true,
        default: null
    },
    imageUrl: {
        type: String,
        trim: true,
        default: null
    },
    isActive: {
        type: Boolean,
        default: true  // Soft disable flag
    },
    createdBy: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true }
});

// Indexes
itemSchema.index({ categoryId: 1 });
itemSchema.index({ isActive: 1 });
itemSchema.index({ categoryId: 1, isActive: 1 });  // Composite index for filtered queries

// Business Rules:
// - Item is created only once (itemCode is immutable after creation)
// - Items cannot be hard deleted if colors/stock exist
// - Disabled items do not appear in billing but historical data remains
// - Item has NO barcode - barcode is at COLOR level only
// - Item stock = sum of its color stocks (calculated, not stored)

module.exports = mongoose.model('Item', itemSchema);
