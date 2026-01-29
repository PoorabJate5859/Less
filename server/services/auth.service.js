/**
 * Authentication Service
 * Handles user authentication with JWT.
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const appConfig = require('../config/app.config');

class AuthService {
    /**
     * Hash a password.
     * @param {string} password - Plain text password
     * @returns {Promise<string>} Hashed password
     */
    static async hashPassword(password) {
        const salt = await bcrypt.genSalt(12);
        return await bcrypt.hash(password, salt);
    }

    /**
     * Compare password with hash.
     * @param {string} password - Plain text password
     * @param {string} hash - Stored hash
     * @returns {Promise<boolean>} Match result
     */
    static async comparePassword(password, hash) {
        return await bcrypt.compare(password, hash);
    }

    /**
     * Generate JWT token.
     * @param {Object} user - User document
     * @returns {string} JWT token
     */
    static generateToken(user) {
        const payload = {
            userId: user._id,
            username: user.username,
            role: user.role,
            warehouseId: user.warehouseId
        };

        return jwt.sign(payload, appConfig.jwt.secret, {
            expiresIn: appConfig.jwt.expiresIn
        });
    }

    /**
     * Verify JWT token.
     * @param {string} token - JWT token
     * @returns {Object} Decoded payload
     */
    static verifyToken(token) {
        return jwt.verify(token, appConfig.jwt.secret);
    }

    /**
     * Login user.
     * @param {string} username - Username
     * @param {string} password - Password
     * @returns {Promise<Object>} User and token
     */
    static async login(username, password) {
        // Find user
        const user = await User.findOne({
            username: username.toLowerCase(),
            isActive: true
        });

        if (!user) {
            throw new Error('Invalid credentials');
        }

        // Verify password
        const isMatch = await this.comparePassword(password, user.passwordHash);
        if (!isMatch) {
            throw new Error('Invalid credentials');
        }

        // Update last login
        user.lastLoginAt = new Date();
        await user.save();

        // Generate token
        const token = this.generateToken(user);

        return {
            user: {
                _id: user._id,
                username: user.username,
                fullName: user.fullName,
                role: user.role,
                warehouseId: user.warehouseId
            },
            token
        };
    }

    /**
     * Create new user (Admin only).
     * @param {Object} userData - User data
     * @param {ObjectId} createdBy - Admin user ID
     * @returns {Promise<User>} Created user
     */
    static async createUser({ username, password, fullName, role, warehouseId, employeeId }, createdBy) {
        // Check if username exists
        const existing = await User.findOne({ username: username.toLowerCase() });
        if (existing) {
            throw new Error('Username already exists');
        }

        // Hash password
        const passwordHash = await this.hashPassword(password);

        // Create user
        const user = new User({
            username: username.toLowerCase(),
            passwordHash,
            fullName,
            role,
            warehouseId: warehouseId || null,
            employeeId: employeeId || null,
            isActive: true
        });

        return await user.save();
    }

    /**
     * Change password.
     * @param {ObjectId} userId - User ID
     * @param {string} currentPassword - Current password
     * @param {string} newPassword - New password
     * @returns {Promise<boolean>} Success
     */
    static async changePassword(userId, currentPassword, newPassword) {
        const user = await User.findById(userId);
        if (!user) {
            throw new Error('User not found');
        }

        // Verify current password
        const isMatch = await this.comparePassword(currentPassword, user.passwordHash);
        if (!isMatch) {
            throw new Error('Current password is incorrect');
        }

        // Hash and save new password
        user.passwordHash = await this.hashPassword(newPassword);
        await user.save();

        return true;
    }

    /**
     * Reset password (Admin only).
     * @param {ObjectId} userId - User ID
     * @param {string} newPassword - New password
     * @returns {Promise<boolean>} Success
     */
    static async resetPassword(userId, newPassword) {
        const user = await User.findById(userId);
        if (!user) {
            throw new Error('User not found');
        }

        user.passwordHash = await this.hashPassword(newPassword);
        await user.save();

        return true;
    }

    /**
     * Get user by ID.
     * @param {ObjectId} userId - User ID
     * @returns {Promise<User>} User document
     */
    static async getUserById(userId) {
        return await User.findById(userId)
            .select('-passwordHash')
            .populate('warehouseId', 'warehouseName')
            .populate('employeeId', 'fullName designation');
    }
}

module.exports = AuthService;
