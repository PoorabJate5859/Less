/**
 * Middleware Index File
 * Central export for all middleware.
 */

const { authenticate, isAuthenticated } = require('./auth.middleware');
const { authorize, adminOnly, anyRole, checkWarehouseAccess } = require('./role.middleware');
const { logActivity, extractClientInfo, createLogger } = require('./logger.middleware');
const { validate, validations } = require('./validation.middleware');

module.exports = {
    // Authentication
    authenticate,
    isAuthenticated,

    // Authorization
    authorize,
    adminOnly,
    anyRole,
    checkWarehouseAccess,

    // Logging
    logActivity,
    extractClientInfo,
    createLogger,

    // Validation
    validate,
    validations
};
