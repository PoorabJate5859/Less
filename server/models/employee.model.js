/**
 * Employee Model
 * Stores employee information and salary details.
 * Employees map directly to login users (optional).
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const employeeSchema = new Schema({
    fullName: {
        type: String,
        required: [true, 'Full name is required'],
        trim: true
    },
    email: {
        type: String,
        trim: true,
        lowercase: true,
        default: null
    },
    phone: {
        type: String,
        trim: true,
        default: null
    },
    address: {
        type: String,
        trim: true,
        default: null
    },
    joiningDate: {
        type: Date,
        required: [true, 'Joining date is required']
    },
    designation: {
        type: String,
        trim: true,
        default: null
    },
    salary: {
        type: mongoose.Types.Decimal128,
        default: 0,
        get: v => parseFloat(v.toString())
    },
    isActive: {
        type: Boolean,
        default: true  // Soft disable flag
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

// Index for faster lookups
employeeSchema.index({ fullName: 1 });
employeeSchema.index({ isActive: 1 });

module.exports = mongoose.model('Employee', employeeSchema);
