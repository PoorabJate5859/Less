/**
 * Invoice Model (Sales Bill Header)
 * Invoice header information for sales transactions.
 * 
 * IMPORTANT: Original invoices are NEVER modified or deleted.
 * Returns create new ledger entries, not delete existing ones.
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const invoiceSchema = new Schema({
    invoiceNumber: {
        type: String,
        required: [true, 'Invoice number is required'],
        unique: true,
        index: true
        // Format: INV-YYYYMMDD-XXXX (auto-generated, immutable)
    },
    invoiceDate: {
        type: Date,
        required: [true, 'Invoice date is required']
    },
    warehouseId: {
        type: Schema.Types.ObjectId,
        ref: 'Warehouse',
        required: [true, 'Warehouse is required']
    },
    customerId: {
        type: Schema.Types.ObjectId,
        ref: 'Customer',
        default: null  // Optional - for registered customers
    },
    customerName: {
        type: String,
        trim: true,
        default: null  // Walk-in customer name
    },
    customerPhone: {
        type: String,
        trim: true,
        default: null
    },
    subtotal: {
        type: mongoose.Types.Decimal128,
        required: true,
        get: v => parseFloat(v.toString())
    },
    discountAmount: {
        type: mongoose.Types.Decimal128,
        default: 0,
        get: v => parseFloat(v.toString())
    },
    taxAmount: {
        type: mongoose.Types.Decimal128,
        default: 0,
        get: v => parseFloat(v.toString())
    },
    grandTotal: {
        type: mongoose.Types.Decimal128,
        required: true,
        get: v => parseFloat(v.toString())
    },
    paymentMethod: {
        type: String,
        enum: {
            values: ['CASH', 'CARD', 'UPI', 'CREDIT'],
            message: '{VALUE} is not a valid payment method'
        },
        required: true,
        default: 'CASH'
    },
    paymentStatus: {
        type: String,
        enum: {
            values: ['PAID', 'PARTIAL', 'PENDING'],
            message: '{VALUE} is not a valid payment status'
        },
        required: true,
        default: 'PAID'
    },
    status: {
        type: String,
        enum: {
            values: ['ACTIVE', 'RETURNED', 'PARTIALLY_RETURNED', 'CANCELLED'],
            message: '{VALUE} is not a valid status'
        },
        default: 'ACTIVE'
    },
    returnStatus: {
        type: String,
        enum: {
            values: ['NONE', 'PARTIALLY_RETURNED', 'FULLY_RETURNED'],
            message: '{VALUE} is not a valid return status'
        },
        default: 'NONE'
    },
    notes: {
        type: String,
        trim: true,
        default: null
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

// Indexes for common queries
invoiceSchema.index({ invoiceDate: -1 });
invoiceSchema.index({ customerId: 1 });
invoiceSchema.index({ status: 1 });
invoiceSchema.index({ returnStatus: 1 });
invoiceSchema.index({ warehouseId: 1, invoiceDate: -1 });

// Business Rules:
// - Invoice number format: INV-YYYYMMDD-XXXX (auto-incremented daily)
// - Invoice number is immutable once generated
// - Cancelled invoices are soft-cancelled, not deleted
// - Original invoices are NEVER modified or deleted
// - Returns create NEW ledger entries, not delete existing ones

module.exports = mongoose.model('Invoice', invoiceSchema);
