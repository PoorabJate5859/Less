/**
 * SalesReturnItem Model
 * Line items for sales returns.
 * 
 * CRITICAL: Items are identified by BARCODE (color-level).
 * Return qty must be <= sold qty for that barcode.
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const salesReturnItemSchema = new Schema({
    salesReturnId: {
        type: Schema.Types.ObjectId,
        ref: 'SalesReturn',
        required: [true, 'Sales Return ID is required'],
        index: true
    },
    barcodeId: {
        type: Schema.Types.ObjectId,
        ref: 'Barcode',
        required: [true, 'Barcode ID is required']
        // Identifies the exact color being returned
    },
    itemId: {
        type: Schema.Types.ObjectId,
        ref: 'Item',
        required: true
    },
    colorId: {
        type: Schema.Types.ObjectId,
        ref: 'Color',
        required: true
    },
    // Snapshots for historical accuracy
    itemName: {
        type: String,
        required: true
    },
    colorName: {
        type: String,
        required: true
    },
    returnQty: {
        type: Number,
        required: [true, 'Return quantity is required'],
        min: [1, 'Return quantity must be at least 1']
    },
    returnPrice: {
        type: mongoose.Types.Decimal128,
        required: true,
        get: v => parseFloat(v.toString())
        // Price at which item is being returned
    },
    lineTotal: {
        type: mongoose.Types.Decimal128,
        required: true,
        get: v => parseFloat(v.toString())
        // returnQty * returnPrice
    }
}, {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true }
});

// Indexes
salesReturnItemSchema.index({ barcodeId: 1 });

// Business Rules:
// - Return qty <= original sold qty (validated at service layer)
// - All returns are barcode-based (color-level)
// - If parent SalesReturn.stockUpdated=true, this creates ledger entry

module.exports = mongoose.model('SalesReturnItem', salesReturnItemSchema);
