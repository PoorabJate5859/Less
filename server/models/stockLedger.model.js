/**
 * StockLedger Model
 * Every stock movement is recorded here. This is the SINGLE SOURCE OF TRUTH for inventory.
 * 
 * CRITICAL: All stock operations are BARCODE-DRIVEN.
 * Stock is tracked COLOR-WISE only.
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const stockLedgerSchema = new Schema({
    barcodeId: {
        type: Schema.Types.ObjectId,
        ref: 'Barcode',
        required: [true, 'Barcode ID is required'],
        index: true
        // Which color's stock
    },
    warehouseId: {
        type: Schema.Types.ObjectId,
        ref: 'Warehouse',
        required: [true, 'Warehouse ID is required'],
        index: true
    },
    transactionType: {
        type: String,
        enum: {
            values: [
                'IN',              // Stock inward
                'OUT',             // Stock outward (manual)
                'ADJUSTMENT',      // Manual correction
                'TRANSFER_IN',     // Transfer received
                'TRANSFER_OUT',    // Transfer sent
                'SALE',            // Sale transaction
                'PURCHASE',        // Purchase transaction
                'SALES_RETURN',    // Sales return (stock IN)
                'PURCHASE_RETURN'  // Purchase return (stock OUT)
            ],
            message: '{VALUE} is not a valid transaction type'
        },
        required: true
    },
    quantity: {
        type: Number,
        required: [true, 'Quantity is required']
        // Positive for IN, negative for OUT
    },
    runningBalance: {
        type: Number,
        required: [true, 'Running balance is required']
        // Balance after this transaction
    },
    referenceType: {
        type: String,
        enum: {
            values: ['MANUAL', 'INVOICE', 'RETURN', 'TRANSFER', 'PURCHASE'],
            message: '{VALUE} is not a valid reference type'
        },
        required: true
    },
    referenceId: {
        type: Schema.Types.ObjectId,
        default: null  // Related document (Invoice ID, PurchaseBill ID, etc.)
    },
    referenceReturnId: {
        type: Schema.Types.ObjectId,
        default: null  // FK to SalesReturn or PurchaseReturn
    },
    notes: {
        type: String,
        trim: true,
        default: null
    },
    createdBy: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Created by user is required']
    }
}, {
    timestamps: true
});

// Compound Index for balance queries - most important index
stockLedgerSchema.index({ barcodeId: 1, warehouseId: 1, createdAt: -1 });

// Additional indexes for reporting
stockLedgerSchema.index({ transactionType: 1 });
stockLedgerSchema.index({ referenceId: 1 });
stockLedgerSchema.index({ referenceReturnId: 1 });
stockLedgerSchema.index({ createdAt: -1 });

// Business Rules:
// - Every stock movement MUST create a ledger entry
// - Running balance is calculated and stored for performance
// - No hard deletes - corrections use ADJUSTMENT type
// - Stock cannot go negative (validation at service layer)
// - This is the SINGLE SOURCE OF TRUTH for all inventory

module.exports = mongoose.model('StockLedger', stockLedgerSchema);
