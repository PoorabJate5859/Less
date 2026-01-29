/**
 * Customer Model (Party)
 * Stores customer information with due tracking.
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const customerSchema = new Schema({
    customerName: {
        type: String,
        required: [true, 'Customer name is required'],
        trim: true,
        index: true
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
customerSchema.index({ isActive: 1 });
customerSchema.index({ phone: 1 });

module.exports = mongoose.model('Customer', customerSchema);
