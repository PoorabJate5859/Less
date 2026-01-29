/**
 * Auth Controller
 * Thin controller - validates request, calls service, returns response.
 * NO business logic here.
 */

const { AuthService } = require('../services');

/**
 * POST /api/auth/login
 * Login with username and password.
 */
const login = async (req, res, next) => {
    try {
        const { username, password } = req.body;

        const result = await AuthService.login(username, password);

        res.json({
            success: true,
            message: 'Login successful',
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/auth/logout
 * Logout current session.
 * (Stateless JWT - client removes token)
 */
const logout = async (req, res, next) => {
    try {
        // Stateless JWT - nothing to do server-side
        // Client should discard token
        res.json({
            success: true,
            message: 'Logout successful'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/auth/me
 * Get current user profile.
 */
const getProfile = async (req, res, next) => {
    try {
        const user = await AuthService.getUserById(req.user.userId);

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
 * POST /api/auth/change-password
 * Change password for current user.
 */
const changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;

        await AuthService.changePassword(
            req.user.userId,
            currentPassword,
            newPassword
        );

        res.json({
            success: true,
            message: 'Password changed successfully'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    login,
    logout,
    getProfile,
    changePassword
};
