/**
 * Warehouse Model
 * Physical locations (warehouses and stores).
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const warehouseSchema = new Schema({
    warehouseName: {
        type: String,
        required: [true, 'Warehouse name is required'],
        unique: true,
        trim: true,
        index: true
    },
    warehouseType: {
        type: String,
        enum: {
            values: ['WAREHOUSE', 'STORE'],
            message: '{VALUE} is not a valid warehouse type'
        },
        required: true,
        default: 'STORE'
    },
    address: {
        type: String,
        trim: true,
        default: null
    },
    phone: {
        type: String,
        trim: true,
        default: null
    },
    isActive: {
        type: Boolean,
        default: true  // Soft disable flag
    }
}, {
    timestamps: true
});

// Business Rules:
// - Stock is tracked separately per warehouse
// - Transfers between warehouses create paired ledger entries
// - At least one location must exist in the system
// - Cannot delete warehouse if stock or invoices exist

module.exports = mongoose.model('Warehouse', warehouseSchema);
