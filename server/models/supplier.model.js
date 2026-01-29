/**
 * Supplier Model (Party)
 * Stores supplier/vendor information with due tracking.
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const supplierSchema = new Schema({
    supplierName: {
        type: String,
        required: [true, 'Supplier name is required'],
        trim: true,
        index: true
    },
    contactPerson: {
        type: String,
        trim: true,
        default: null
    },
    phone: {
        type: String,
        trim: true,
        default: null
    },
    email: {
        type: String,
        trim: true,
        lowercase: true,
        default: null
    },
    address: {
        type: String,
        trim: true,
        default: null
    },
    gstNumber: {
        type: String,
        trim: true,
        uppercase: true,
        default: null
    },
    openingBalance: {
        type: mongoose.Types.Decimal128,
        default: 0,
        get: v => parseFloat(v.toString())
    },
    currentDue: {
        type: mongoose.Types.Decimal128,
        default: 0,
        get: v => parseFloat(v.toString())
        // Running balance - updated on bill create/modify/delete/return
    },
    isActive: {
        type: Boolean,
        default: true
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
supplierSchema.index({ isActive: 1 });

module.exports = mongoose.model('Supplier', supplierSchema);
