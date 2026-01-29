/**
 * InvoiceItem Model
 * Line items for each sales invoice.
 * 
 * CRITICAL: Items are identified by BARCODE (color-level).
 * Prices are locked/snapshot at time of billing.
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const invoiceItemSchema = new Schema({
    invoiceId: {
        type: Schema.Types.ObjectId,
        ref: 'Invoice',
        required: [true, 'Invoice ID is required'],
        index: true
    },
    barcodeId: {
        type: Schema.Types.ObjectId,
        ref: 'Barcode',
        required: [true, 'Barcode ID is required']
        // Scanned barcode - this is the KEY identifier
    },
    itemId: {
        type: Schema.Types.ObjectId,
        ref: 'Item',
        required: true
        // Denormalized for performance
    },
    colorId: {
        type: Schema.Types.ObjectId,
        ref: 'Color',
        required: true
        // Denormalized for performance
    },
    // Snapshots at billing time (historical accuracy)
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
    unitPrice: {
        type: mongoose.Types.Decimal128,
        required: true,
        get: v => parseFloat(v.toString())
        // Price per unit at billing time - LOCKED
    },
    discountPercent: {
        type: mongoose.Types.Decimal128,
        default: 0,
        get: v => parseFloat(v.toString())
    },
    lineTotal: {
        type: mongoose.Types.Decimal128,
        required: true,
        get: v => parseFloat(v.toString())
        // quantity * unitPrice - discount
    },
    returnedQuantity: {
        type: Number,
        default: 0  // Quantity returned (for partial returns tracking)
    }
}, {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true }
});

// Indexes
invoiceItemSchema.index({ barcodeId: 1 });
invoiceItemSchema.index({ itemId: 1 });

// Business Rules:
// - Item/color names are snapshots (historical accuracy)
// - Prices are LOCKED at time of billing
// - Returns update returnedQuantity, not delete the row
// - All items are identified by BARCODE (color-level)

module.exports = mongoose.model('InvoiceItem', invoiceItemSchema);
