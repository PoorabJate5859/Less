/**
 * PurchaseReturn Model
 * Purchase return header information.
 * 
 * CRITICAL RETURN RULES:
 * - Original purchase bills are NEVER modified or deleted
 * - Returns ALWAYS create new ledger entries
 * - Stock update on return is OPTIONAL (explicit user confirmation)
 * - All stock updates are barcode-based & color-wise
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const purchaseReturnSchema = new Schema({
    purchaseReturnNumber: {
        type: String,
        required: [true, 'Purchase return number is required'],
        unique: true,
        index: true
        // Format: PRT-YYYYMMDD-XXXX (auto-generated)
    },
    purchaseReturnDate: {
        type: Date,
        required: [true, 'Purchase return date is required']
    },
    originalPurchaseId: {
        type: Schema.Types.ObjectId,
        ref: 'PurchaseBill',
        required: [true, 'Original purchase is required'],
        index: true
    },
    supplierId: {
        type: Schema.Types.ObjectId,
        ref: 'Supplier',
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
        // TRUE = stock adjusted (barcode-wise, qty OUT)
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
purchaseReturnSchema.index({ purchaseReturnDate: -1 });
purchaseReturnSchema.index({ status: 1 });

// Business Rules:
// - Returns NEVER modify original purchase bills
// - Returns ALWAYS create new records
// - Stock update is OPTIONAL (user chooses)
// - If stockUpdated=true, returned qty is deducted from stock via barcode ledger

module.exports = mongoose.model('PurchaseReturn', purchaseReturnSchema);
