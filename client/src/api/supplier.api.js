/**
 * Supplier API Service
 * Supplier management operations.
 */

import apiClient from './client';

/**
 * Get list of suppliers.
 */
export const getSuppliers = async (params = {}) => {
    const response = await apiClient.get('/suppliers', { params });
    return response.data;
};

/**
 * Get supplier by ID.
 */
export const getSupplierById = async (id) => {
    const response = await apiClient.get(`/suppliers/${id}`);
    return response.data;
};

/**
 * Get supplier purchase history.
 */
export const getSupplierPurchases = async (id, params = {}) => {
    const response = await apiClient.get(`/suppliers/${id}/purchases`, { params });
    return response.data;
};

/**
 * Get supplier due amount.
 */
export const getSupplierDues = async (id) => {
    const response = await apiClient.get(`/suppliers/${id}/dues`);
    return response.data;
};

/**
 * Create new supplier (Admin only).
 */
export const createSupplier = async (data) => {
    const response = await apiClient.post('/suppliers', data);
    return response.data;
};

/**
 * Update supplier (Admin only).
 */
export const updateSupplier = async (id, data) => {
    const response = await apiClient.put(`/suppliers/${id}`, data);
    return response.data;
};

export const supplierApi = {
    getSuppliers,
    getSupplierById,
    getSupplierPurchases,
    getSupplierDues,
    createSupplier,
    updateSupplier
};

export default supplierApi;
