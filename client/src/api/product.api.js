/**
 * Product API Service
 */

import api from './client';

export const productApi = {
    /**
     * Get all products.
     */
    getAll: async (params = {}) => {
        const response = await api.get('/products', { params });
        return response.data;
    },

    /**
     * Get product by ID with colors.
     */
    getById: async (id) => {
        const response = await api.get(`/products/${id}`);
        return response.data;
    },

    /**
     * Create product.
     */
    create: async (data) => {
        const response = await api.post('/products', data);
        return response.data;
    },

    /**
     * Update product.
     */
    update: async (id, data) => {
        const response = await api.put(`/products/${id}`, data);
        return response.data;
    },

    /**
     * Disable product.
     */
    disable: async (id) => {
        const response = await api.patch(`/products/${id}/disable`);
        return response.data;
    },

    /**
     * Enable product.
     */
    enable: async (id) => {
        const response = await api.patch(`/products/${id}/enable`);
        return response.data;
    }
};

export default productApi;
