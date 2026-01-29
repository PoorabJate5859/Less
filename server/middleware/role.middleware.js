/**
 * Role-Based Access Control Middleware
 * Restricts access based on user roles (Admin / Staff).
 */

const appConfig = require('../config/app.config');

/**
 * Check if user has required role.
 * @param {...string} allowedRoles - Roles that can access the route
 */
const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required.'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Insufficient permissions.'
            });
        }

        next();
    };
};

/**
 * Admin only access.
 */
const adminOnly = authorize(appConfig.roles.ADMIN);

/**
 * Any authenticated user (Admin or Staff).
 */
const anyRole = authorize(appConfig.roles.ADMIN, appConfig.roles.STAFF);

/**
 * Check warehouse access for staff.
 * Staff can only access their assigned warehouse.
 */
const checkWarehouseAccess = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required.'
        });
    }

    // Admin can access all warehouses
    if (req.user.role === appConfig.roles.ADMIN) {
        return next();
    }

    // Staff must have warehouseId assigned
    if (!req.user.warehouseId) {
        return res.status(403).json({
            success: false,
            message: 'No warehouse assigned to user.'
        });
    }

    // Get warehouseId from request (body, params, or query)
    const requestWarehouseId =
        req.body.warehouseId ||
        req.params.warehouseId ||
        req.query.warehouseId;

    // If warehouseId is specified, verify it matches user's assigned warehouse
    if (requestWarehouseId && requestWarehouseId.toString() !== req.user.warehouseId.toString()) {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Cannot access other warehouses.'
        });
    }

    // Auto-set warehouseId for staff if not provided
    if (!requestWarehouseId) {
        if (req.body) req.body.warehouseId = req.user.warehouseId;
        if (req.query) req.query.warehouseId = req.user.warehouseId;
    }

    next();
};

module.exports = {
    authorize,
    adminOnly,
    anyRole,
    checkWarehouseAccess
};
