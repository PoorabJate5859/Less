/**
 * Expense Model
 * Expense tracking for financial management.
 * 
 * IMPORTANT: Expense has NO effect on stock.
 * It is a financial-only entity.
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const expenseSchema = new Schema({
    expenseNumber: {
        type: String,
        required: true,
        unique: true,
        index: true
        // Format: EXP-YYYYMMDD-XXXX
    },
    expenseDate: {
        type: Date,
        required: [true, 'Expense date is required']
    },
    expenseCategory: {
        type: String,
        required: [true, 'Expense category is required'],
        trim: true
        // e.g., Rent, Utilities, Salary, Transportation, Miscellaneous
    },
    amount: {
        type: mongoose.Types.Decimal128,
        required: [true, 'Amount is required'],
        get: v => parseFloat(v.toString())
    },
    description: {
        type: String,
        trim: true,
        default: null
    },
    paymentMode: {
        type: String,
        enum: {
            values: ['CASH', 'BANK', 'UPI', 'OTHER'],
            message: '{VALUE} is not a valid payment mode'
        },
        required: true,
        default: 'CASH'
    },
    referenceNumber: {
        type: String,
        trim: true,
        default: null  // Bank ref, cheque number, etc.
    },
    isActive: {
        type: Boolean,
        default: true  // For soft delete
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
expenseSchema.index({ expenseDate: -1 });
expenseSchema.index({ expenseCategory: 1 });
expenseSchema.index({ isActive: 1 });

// Business Rules:
// - Expense has NO effect on stock
// - Expense is a financial-only entity
// - Used for expense reporting and tracking

module.exports = mongoose.model('Expense', expenseSchema);
