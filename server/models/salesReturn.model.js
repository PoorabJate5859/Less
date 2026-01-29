/**
 * SalesReturn Model
 * Sales return header information.
 * 
 * CRITICAL RETURN RULES:
 * - Original invoices are NEVER modified or deleted
 * - Returns ALWAYS create new ledger entries
 * - Stock update on return is OPTIONAL (explicit user confirmation)
 * - All stock updates are barcode-based & color-wise
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const salesReturnSchema = new Schema({
    salesReturnNumber: {
        type: String,
        required: [true, 'Sales return number is required'],
        unique: true,
        index: true
        // Format: SRT-YYYYMMDD-XXXX (auto-generated)
    },
    salesReturnDate: {
        type: Date,
        required: [true, 'Sales return date is required']
    },
    originalInvoiceId: {
        type: Schema.Types.ObjectId,
        ref: 'Invoice',
        required: [true, 'Original invoice is required'],
        index: true
    },
    customerId: {
        type: Schema.Types.ObjectId,
        ref: 'Customer',
        default: null
    },
    warehouseId: {
        type: Schema.Types.ObjectId,
        ref: 'Warehouse',
        required: true
    },
    totalReturnAmount: {
        type: mongoose.Types.Decimal128,
        required: true,
        get: v => parseFloat(v.toString())
    },
    stockUpdated: {
        type: Boolean,
        required: true
        // TRUE = stock adjusted (barcode-wise)
        // FALSE = financial return only
    },
    remarks: {
        type: String,
        trim: true,
        default: null
    },
    status: {
        type: String,
        enum: {
            values: ['COMPLETED', 'CANCELLED'],
            message: '{VALUE} is not a valid status'
        },
        default: 'COMPLETED'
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
salesReturnSchema.index({ salesReturnDate: -1 });
salesReturnSchema.index({ status: 1 });

// Business Rules:
// - Returns NEVER modify original invoices
// - Returns ALWAYS create new records
// - Stock update is OPTIONAL (user chooses)
// - If stockUpdated=true, returned qty is added back to stock via barcode ledger
// - Multiple returns against same invoice are allowed

module.exports = mongoose.model('SalesReturn', salesReturnSchema);
