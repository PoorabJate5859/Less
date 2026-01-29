/**
 * Authentication Middleware
 * JWT validation and user session handling.
 */

const jwt = require('jsonwebtoken');
const appConfig = require('../config/app.config');
const User = require('../models/user.model');

/**
 * Verify JWT token and attach user to request.
 */
const authenticate = async (req, res, next) => {
    try {
        // Get token from header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Access denied. No token provided.'
            });
        }

        const token = authHeader.split(' ')[1];

        // Verify token
        const decoded = jwt.verify(token, appConfig.jwt.secret);

        // Get user
        const user = await User.findById(decoded.userId)
            .select('-passwordHash');

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid token. User not found.'
            });
        }

        if (!user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Account is deactivated.'
            });
        }

        // Attach user to request
        req.user = {
            userId: user._id,
            username: user.username,
            fullName: user.fullName,
            role: user.role,
            warehouseId: user.warehouseId
        };

        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Invalid token.'
            });
        }
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expired.'
            });
        }
        return res.status(500).json({
            success: false,
            message: 'Authentication error.'
        });
    }
};

/**
 * Check if user is authenticated (alias).
 */
const isAuthenticated = authenticate;

module.exports = {
    authenticate,
    isAuthenticated
};
