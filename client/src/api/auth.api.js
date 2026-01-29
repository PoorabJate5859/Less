/**
 * Auth API Service
 * Login, logout, profile operations.
 */

import api from './client';

export const authApi = {
    /**
     * Login with username and password.
     */
    login: async (username, password) => {
        const response = await api.post('/auth/login', { username, password });
        return response.data;
    },

    /**
     * Logout current user.
     */
    logout: async () => {
        const response = await api.post('/auth/logout');
        return response.data;
    },

    /**
     * Get current user profile.
     */
    getProfile: async () => {
        const response = await api.get('/auth/me');
        return response.data;
    },

    /**
     * Change password.
     */
    changePassword: async (currentPassword, newPassword) => {
        const response = await api.post('/auth/change-password', {
            currentPassword,
            newPassword
        });
        return response.data;
    }
};

export default authApi;
