/**
 * API Client Configuration
 * Axios instance with interceptors for auth and error handling.
 */

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Request interceptor - Add auth token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor - Handle errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const { response } = error;

        // Handle 401 - Unauthorized
        if (response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
            return Promise.reject(new Error('Session expired. Please login again.'));
        }

        // Handle 403 - Forbidden
        if (response?.status === 403) {
            return Promise.reject(new Error('Access denied. Insufficient permissions.'));
        }

        // Handle validation errors
        if (response?.status === 400) {
            const message = response.data?.message || 'Validation error';
            const errors = response.data?.errors;
            if (errors?.length) {
                const errorMsg = errors.map(e => e.message).join(', ');
                return Promise.reject(new Error(errorMsg));
            }
            return Promise.reject(new Error(message));
        }

        // Handle 404
        if (response?.status === 404) {
            return Promise.reject(new Error(response.data?.message || 'Resource not found'));
        }

        // Handle network errors
        if (!response) {
            return Promise.reject(new Error('Network error. Please check your connection.'));
        }

        // Default error
        return Promise.reject(new Error(response.data?.message || 'An error occurred'));
    }
);

export default api;
