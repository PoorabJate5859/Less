/**
 * User Model (Employee Login)
 * Stores all system users with role-based access.
 * Admin creates employee login accounts - NO public signup.
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const userSchema = new Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    lowercase: true,
    index: true
  },
  passwordHash: {
    type: String,
    required: [true, 'Password is required']
  },
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true
  },
  role: {
    type: String,
    enum: {
      values: ['admin', 'staff'],
      message: '{VALUE} is not a valid role'
    },
    required: [true, 'Role is required'],
    default: 'staff'
  },
  warehouseId: {
    type: Schema.Types.ObjectId,
    ref: 'Warehouse',
    default: null  // Nullable - Admin can access all warehouses
  },
  employeeId: {
    type: Schema.Types.ObjectId,
    ref: 'Employee',
    default: null  // Optional link to Employee record
  },
  isActive: {
    type: Boolean,
    default: true  // Soft disable flag
  },
  lastLoginAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true  // createdAt, updatedAt
});

// Business Rules:
// - Admin can access all warehouses/stores
// - Staff is restricted to assigned warehouse only
// - Deactivated users cannot login but records are retained

module.exports = mongoose.model('User', userSchema);
