/**
 * ActivityLog Model
 * Complete audit trail of all system actions.
 * 
 * Logs are append-only, never modified or deleted.
 * Used for audit compliance and debugging.
 */

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const activityLogSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'User ID is required'],
        index: true
    },
    action: {
        type: String,
        required: [true, 'Action is required']
        // e.g., 'CREATE_ITEM', 'STOCK_IN', 'GENERATE_INVOICE', 'SALES_RETURN'
    },
    entityType: {
        type: String,
        required: [true, 'Entity type is required']
        // e.g., 'Item', 'Invoice', 'Stock', 'SalesReturn', 'Category'
    },
    entityId: {
        type: Schema.Types.ObjectId,
        default: null  // Related document ID
    },
    previousValue: {
        type: Schema.Types.Mixed,
        default: null  // State before change (JSON)
    },
    newValue: {
        type: Schema.Types.Mixed,
        default: null  // State after change (JSON)
    },
    ipAddress: {
        type: String,
        default: null
    },
    userAgent: {
        type: String,
        default: null
    }
}, {
    timestamps: true  // createdAt is the action timestamp
});

// Indexes for efficient querying
activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ entityType: 1, entityId: 1 });
activityLogSchema.index({ action: 1 });
activityLogSchema.index({ userId: 1, createdAt: -1 });

// Business Rules:
// - All critical operations MUST log
// - Logs are APPEND-ONLY, never modified or deleted
// - Used for audit compliance and debugging
// - All return actions must be logged

module.exports = mongoose.model('ActivityLog', activityLogSchema);
