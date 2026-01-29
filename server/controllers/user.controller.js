/**
 * User Controller
 * Admin-only user management.
 * Thin controller - delegates to AuthService.
 */

const { AuthService } = require('../services');
const User = require('../models/user.model');

/**
 * GET /api/users
 * List all users.
 */
const getUsers = async (req, res, next) => {
    try {
        const users = await User.find()
            .select('-passwordHash')
            .populate('warehouseId', 'warehouseName')
            .populate('employeeId', 'fullName')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: users
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/users
 * Create new user account.
 */
const createUser = async (req, res, next) => {
    try {
        const user = await AuthService.createUser(req.body, req.user.userId);

        res.status(201).json({
            success: true,
            message: 'User created successfully',
            data: {
                _id: user._id,
                username: user.username,
                fullName: user.fullName,
                role: user.role
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/users/:id
 * Get user details.
 */
const getUserById = async (req, res, next) => {
    try {
        const user = await AuthService.getUserById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            data: user
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /api/users/:id
 * Update user.
 */
const updateUser = async (req, res, next) => {
    try {
        const { fullName, role, warehouseId, employeeId, isActive } = req.body;

        const user = await User.findByIdAndUpdate(
            req.params.id,
            { fullName, role, warehouseId, employeeId, isActive },
            { new: true, runValidators: true }
        ).select('-passwordHash');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            message: 'User updated successfully',
            data: user
        });
    } catch (error) {
        next(error);
    }
};

/**
 * DELETE /api/users/:id
 * Deactivate user (soft delete).
 */
const deactivateUser = async (req, res, next) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { isActive: false },
            { new: true }
        ).select('-passwordHash');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            message: 'User deactivated successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/users/:id/reset-password
 * Reset user password (Admin only).
 */
const resetPassword = async (req, res, next) => {
    try {
        const { newPassword } = req.body;

        await AuthService.resetPassword(req.params.id, newPassword);

        res.json({
            success: true,
            message: 'Password reset successfully'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getUsers,
    createUser,
    getUserById,
    updateUser,
    deactivateUser,
    resetPassword
};
