/**
 * PurchaseBillItem Model
 * Line items for each purchase bill.
 * 
 * CRITICAL: Items are identified by BARCODE (color-level).
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const purchaseBillItemSchema = new Schema({
    purchaseBillId: {
        type: Schema.Types.ObjectId,
        ref: 'PurchaseBill',
        required: [true, 'Purchase Bill ID is required'],
        index: true
    },
    barcodeId: {
        type: Schema.Types.ObjectId,
        ref: 'Barcode',
        required: [true, 'Barcode ID is required']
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
    // Snapshots at purchase time
    itemName: {
        type: String,
        required: true
    },
    colorName: {
        type: String,
        required: true
    },
    quantity: {
        type: Number,
        required: [true, 'Quantity is required'],
        min: [1, 'Quantity must be at least 1']
    },
    unitCost: {
        type: mongoose.Types.Decimal128,
        required: true,
        get: v => parseFloat(v.toString())
    },
    lineTotal: {
        type: mongoose.Types.Decimal128,
        required: true,
        get: v => parseFloat(v.toString())
    },
    returnedQuantity: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true }
});

// Indexes
purchaseBillItemSchema.index({ barcodeId: 1 });
purchaseBillItemSchema.index({ itemId: 1 });

module.exports = mongoose.model('PurchaseBillItem', purchaseBillItemSchema);
