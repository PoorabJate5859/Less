/**
 * Color API Service
 */

import api from './client';

export const colorApi = {
    /**
     * Get colors for a product.
     */
    getByProduct: async (productId) => {
        const response = await api.get(`/products/${productId}/colors`);
        return response.data;
    },

    /**
     * Get color by ID.
     */
    getById: async (id) => {
        const response = await api.get(`/colors/${id}`);
        return response.data;
    },

    /**
     * Create color for product (generates barcode).
     */
    create: async (productId, data) => {
        const response = await api.post(`/products/${productId}/colors`, data);
        return response.data;
    },

    /**
     * Update color.
     */
    update: async (id, data) => {
        const response = await api.put(`/colors/${id}`, data);
        return response.data;
    },

    /**
     * Disable color.
     */
    disable: async (id) => {
        const response = await api.patch(`/colors/${id}/disable`);
        return response.data;
    },

    /**
     * Enable color.
     */
    enable: async (id) => {
        const response = await api.patch(`/colors/${id}/enable`);
        return response.data;
    }
};

export default colorApi;
