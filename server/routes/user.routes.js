/**
 * User Routes
 * Admin-only user management endpoints.
 */

const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authenticate, adminOnly, validate, validations } = require('../middleware');
const { body, param } = require('express-validator');

// All routes require authentication + admin role
router.use(authenticate);
router.use(adminOnly);

/**
 * GET /api/users
 * List all users
 */
router.get('/', userController.getUsers);

/**
 * POST /api/users
 * Create new user account
 */
router.post(
    '/',
    validations.createUser,
    validate,
    userController.createUser
);

/**
 * GET /api/users/:id
 * Get user details
 */
router.get(
    '/:id',
    param('id').isMongoId().withMessage('Invalid user ID'),
    validate,
    userController.getUserById
);

/**
 * PUT /api/users/:id
 * Update user
 */
router.put(
    '/:id',
    [
        param('id').isMongoId().withMessage('Invalid user ID'),
        body('fullName').optional().trim().notEmpty(),
        body('role').optional().isIn(['admin', 'staff']),
        body('warehouseId').optional().isMongoId(),
        body('isActive').optional().isBoolean()
    ],
    validate,
    userController.updateUser
);

/**
 * DELETE /api/users/:id
 * Deactivate user
 */
router.delete(
    '/:id',
    param('id').isMongoId().withMessage('Invalid user ID'),
    validate,
    userController.deactivateUser
);

/**
 * POST /api/users/:id/reset-password
 * Reset user password
 */
router.post(
    '/:id/reset-password',
    [
        param('id').isMongoId().withMessage('Invalid user ID'),
        body('newPassword')
            .notEmpty().withMessage('New password is required')
            .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    ],
    validate,
    userController.resetPassword
);

module.exports = router;
