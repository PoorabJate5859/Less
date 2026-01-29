/**
 * Category Model (NEW MASTER ENTITY)
 * 
 * CATEGORY SAFETY CLAUSE:
 * - Category is a classification layer ONLY
 * - Category has NO barcode
 * - Category has NO stock
 * - Category has NO ledger impact
 * - Category is used for product grouping, filtering, search, and reporting ONLY
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const categorySchema = new Schema({
    categoryName: {
        type: String,
        required: [true, 'Category name is required'],
        unique: true,
        trim: true,
        index: true
    },
    description: {
        type: String,
        trim: true,
        default: null
    },
    isActive: {
        type: Boolean,
        default: true  // Soft disable only, no hard delete
    },
    createdBy: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true
});

// Business Rules:
// - Category is ONLY for classification (NO stock, NO barcode, NO ledger)
// - Soft disable only - no hard delete allowed if products exist
// - Category dropdown is mandatory when creating/editing products

module.exports = mongoose.model('Category', categorySchema);
