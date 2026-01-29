/**
 * Auth Routes
 * Public and authenticated endpoints for authentication.
 */

const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticate, validate, validations } = require('../middleware');
const { body } = require('express-validator');

/**
 * POST /api/auth/login
 * Public - Login with username/password
 */
router.post(
    '/login',
    validations.login,
    validate,
    authController.login
);

/**
 * POST /api/auth/logout
 * Authenticated - Logout current session
 */
router.post(
    '/logout',
    authenticate,
    authController.logout
);

/**
 * GET /api/auth/me
 * Authenticated - Get current user profile
 */
router.get(
    '/me',
    authenticate,
    authController.getProfile
);

/**
 * POST /api/auth/change-password
 * Authenticated - Change password
 */
router.post(
    '/change-password',
    authenticate,
    [
        body('currentPassword').notEmpty().withMessage('Current password is required'),
        body('newPassword')
            .notEmpty().withMessage('New password is required')
            .isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
    ],
    validate,
    authController.changePassword
);

module.exports = router;
