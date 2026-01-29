/**
 * Sales API Service
 * Sales invoice operations.
 * 
 * CRITICAL RULES:
 * - Sales are barcode-driven (items require barcodeId)
 * - BarcodeValue is NEVER exposed
 * - Stock validation done by backend
 */

import apiClient from './client';

/**
 * Get list of sales invoices.
 * @param {Object} params - Query parameters
 * @param {string} [params.warehouseId] - Filter by warehouse
 * @param {string} [params.customerId] - Filter by customer
 * @param {string} [params.status] - Filter by status (ACTIVE, RETURNED, PARTIALLY_RETURNED, CANCELLED)
 * @param {Date} [params.startDate] - Filter by start date
 * @param {Date} [params.endDate] - Filter by end date
 * @param {number} [params.limit] - Items per page
 * @param {number} [params.skip] - Skip count
 */
export const getSales = async (params = {}) => {
    const queryParams = { ...params };
    if (queryParams.startDate) queryParams.startDate = new Date(queryParams.startDate).toISOString();
    if (queryParams.endDate) queryParams.endDate = new Date(queryParams.endDate).toISOString();

    const response = await apiClient.get('/sales', { params: queryParams });
    return response.data;
};

/**
 * Get sales invoice by ID.
 * @param {string} id - Invoice ID
 */
export const getSaleById = async (id) => {
    const response = await apiClient.get(`/sales/${id}`);
    return response.data;
};

/**
 * Create new sales invoice.
 * @param {Object} data - Invoice data
 * @param {string} data.warehouseId - Warehouse ID (required)
 * @param {string} [data.customerId] - Customer ID (optional)
 * @param {string} [data.customerName] - Walk-in customer name
 * @param {string} [data.customerPhone] - Customer phone
 * @param {Array} data.items - Invoice items
 * @param {string} data.items[].barcodeId - Barcode ID (required)
 * @param {number} data.items[].quantity - Quantity (min 1)
 * @param {number} data.items[].unitPrice - Unit price
 * @param {number} [data.items[].discountPercent] - Discount percentage
 * @param {number} [data.discountAmount] - Overall discount
 * @param {number} [data.taxAmount] - Tax amount
 * @param {string} [data.paymentMethod] - CASH, CARD, UPI, CREDIT
 * @param {string} [data.paymentStatus] - PAID, PARTIAL, PENDING
 * @param {string} [data.notes] - Notes
 */
export const createSale = async (data) => {
    const response = await apiClient.post('/sales', data);
    return response.data;
};

/**
 * Update sales invoice.
 * @param {string} id - Invoice ID
 * @param {Object} data - Update data
 * @param {boolean} data.updateStock - Required flag
 */
export const updateSale = async (id, data) => {
    const response = await apiClient.put(`/sales/${id}`, data);
    return response.data;
};

/**
 * Cancel sales invoice.
 * @param {string} id - Invoice ID
 * @param {boolean} updateStock - Whether to restore stock
 */
export const cancelSale = async (id, updateStock = true) => {
    const response = await apiClient.delete(`/sales/${id}`, {
        data: { updateStock }
    });
    return response.data;
};

/**
 * Get print payload for invoice.
 * @param {string} id - Invoice ID
 */
export const printSale = async (id) => {
    const response = await apiClient.post(`/sales/${id}/print`);
    return response.data;
};

/**
 * Get returnable items for an invoice.
 * @param {string} id - Invoice ID
 */
export const getReturnableItems = async (id) => {
    const response = await apiClient.get(`/sales/${id}/returnable-items`);
    return response.data;
};

export const salesApi = {
    getSales,
    getSaleById,
    createSale,
    updateSale,
    cancelSale,
    printSale,
    getReturnableItems
};

export default salesApi;
