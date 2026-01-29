/**
 * Category API Service
 */

import api from './client';

/**
 * Get all categories.
 */
export const getCategories = async (params = {}) => {
    const response = await api.get('/categories', { params });
    return response.data;
};

/**
 * Get category by ID.
 */
export const getCategoryById = async (id) => {
    const response = await api.get(`/categories/${id}`);
    return response.data;
};

/**
 * Create category.
 */
export const createCategory = async (data) => {
    const response = await api.post('/categories', data);
    return response.data;
};

/**
 * Update category.
 */
export const updateCategory = async (id, data) => {
    const response = await api.put(`/categories/${id}`, data);
    return response.data;
};

/**
 * Disable category.
 */
export const disableCategory = async (id) => {
    const response = await api.patch(`/categories/${id}/disable`);
    return response.data;
};

/**
 * Enable category.
 */
export const enableCategory = async (id) => {
    const response = await api.patch(`/categories/${id}/enable`);
    return response.data;
};

export const categoryApi = {
    getAll: getCategories,
    getById: getCategoryById,
    create: createCategory,
    update: updateCategory,
    disable: disableCategory,
    enable: enableCategory
};

export default categoryApi;
