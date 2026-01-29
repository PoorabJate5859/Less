/**
 * PurchaseBill Model
 * Purchase invoice header information.
 * 
 * IMPORTANT: Original purchase bills are NEVER modified or deleted.
 * Returns create new ledger entries, not delete existing ones.
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const purchaseBillSchema = new Schema({
    purchaseNumber: {
        type: String,
        required: [true, 'Purchase number is required'],
        unique: true,
        index: true
        // Format: PUR-YYYYMMDD-XXXX (auto-generated, immutable)
    },
    purchaseDate: {
        type: Date,
        required: [true, 'Purchase date is required']
    },
    warehouseId: {
        type: Schema.Types.ObjectId,
        ref: 'Warehouse',
        required: [true, 'Warehouse is required']
    },
    supplierId: {
        type: Schema.Types.ObjectId,
        ref: 'Supplier',
        default: null
    },
    supplierName: {
        type: String,
        trim: true,
        default: null
    },
    supplierInvoiceNumber: {
        type: String,
        trim: true,
        default: null  // Vendor's invoice reference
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
            values: ['CASH', 'BANK', 'UPI', 'CREDIT'],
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

// Indexes
purchaseBillSchema.index({ purchaseDate: -1 });
purchaseBillSchema.index({ supplierId: 1 });
purchaseBillSchema.index({ status: 1 });
purchaseBillSchema.index({ returnStatus: 1 });
purchaseBillSchema.index({ warehouseId: 1, purchaseDate: -1 });

// Business Rules:
// - Purchase number is immutable once generated
// - Original purchase bills are NEVER modified or deleted
// - Returns create NEW ledger entries

module.exports = mongoose.model('PurchaseBill', purchaseBillSchema);
