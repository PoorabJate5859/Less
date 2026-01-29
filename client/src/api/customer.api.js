/**
 * Customer API Service
 * Customer management operations.
 */

import apiClient from './client';

/**
 * Get list of customers.
 * @param {Object} params - Query parameters
 * @param {string} [params.search] - Search by name/phone
 * @param {boolean} [params.includeInactive] - Include inactive customers
 * @param {number} [params.limit] - Items per page
 * @param {number} [params.skip] - Skip count
 */
export const getCustomers = async (params = {}) => {
    const response = await apiClient.get('/customers', { params });
    return response.data;
};

/**
 * Get customer by ID.
 * @param {string} id - Customer ID
 */
export const getCustomerById = async (id) => {
    const response = await apiClient.get(`/customers/${id}`);
    return response.data;
};

/**
 * Get customer sales history.
 * @param {string} id - Customer ID
 * @param {Object} params - Query parameters
 */
export const getCustomerSales = async (id, params = {}) => {
    const response = await apiClient.get(`/customers/${id}/sales`, { params });
    return response.data;
};

/**
 * Get customer due amount.
 * @param {string} id - Customer ID
 */
export const getCustomerDues = async (id) => {
    const response = await apiClient.get(`/customers/${id}/dues`);
    return response.data;
};

/**
 * Create new customer (Admin only).
 * @param {Object} data - Customer data
 */
export const createCustomer = async (data) => {
    const response = await apiClient.post('/customers', data);
    return response.data;
};

/**
 * Update customer (Admin only).
 * @param {string} id - Customer ID
 * @param {Object} data - Update data
 */
export const updateCustomer = async (id, data) => {
    const response = await apiClient.put(`/customers/${id}`, data);
    return response.data;
};

export const customerApi = {
    getCustomers,
    getCustomerById,
    getCustomerSales,
    getCustomerDues,
    createCustomer,
    updateCustomer
};

export default customerApi;
