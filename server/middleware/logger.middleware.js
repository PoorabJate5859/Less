/**
 * Activity Logger Middleware
 * Logs all critical operations to ActivityLogs collection.
 */

const ActivityLog = require('../models/activityLog.model');

/**
 * Log an activity.
 * @param {Object} params - Log parameters
 */
const logActivity = async ({
    userId,
    action,
    entityType,
    entityId = null,
    previousValue = null,
    newValue = null,
    ipAddress = null,
    userAgent = null
}) => {
    try {
        await ActivityLog.create({
            userId,
            action,
            entityType,
            entityId,
            previousValue,
            newValue,
            ipAddress,
            userAgent
        });
    } catch (error) {
        // Log error but don't fail the request
        console.error('Activity log error:', error.message);
    }
};

/**
 * Middleware to extract IP and user agent.
 */
const extractClientInfo = (req, res, next) => {
    req.clientInfo = {
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent')
    };
    next();
};

/**
 * Create activity logger for a specific action.
 * @param {string} action - Action name
 * @param {string} entityType - Entity type
 */
const createLogger = (action, entityType) => {
    return async (req, entityId, previousValue = null, newValue = null) => {
        await logActivity({
            userId: req.user?.userId,
            action,
            entityType,
            entityId,
            previousValue,
            newValue,
            ipAddress: req.clientInfo?.ipAddress,
            userAgent: req.clientInfo?.userAgent
        });
    };
};

module.exports = {
    logActivity,
    extractClientInfo,
    createLogger
};
