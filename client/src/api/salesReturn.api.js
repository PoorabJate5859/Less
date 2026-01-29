/**
 * Sales Return API Service
 * 
 * CRITICAL RULES:
 * - Original invoice is READ-ONLY
 * - updateStock flag is REQUIRED
 * - All items need barcodeId
 */

import apiClient from './client';

/**
 * Get list of sales returns.
 */
export const getSalesReturns = async (params = {}) => {
    const queryParams = { ...params };
    if (queryParams.startDate) queryParams.startDate = new Date(queryParams.startDate).toISOString();
    if (queryParams.endDate) queryParams.endDate = new Date(queryParams.endDate).toISOString();

    const response = await apiClient.get('/sales-returns', { params: queryParams });
    return response.data;
};

/**
 * Get sales return by ID.
 */
export const getSalesReturnById = async (id) => {
    const response = await apiClient.get(`/sales-returns/${id}`);
    return response.data;
};

/**
 * Get returns for a specific invoice.
 */
export const getReturnsByInvoice = async (invoiceId) => {
    const response = await apiClient.get(`/sales-returns/by-invoice/${invoiceId}`);
    return response.data;
};

/**
 * Create sales return.
 * @param {Object} data - Return data
 * @param {string} data.originalInvoiceId - Original invoice ID (required)
 * @param {boolean} data.updateStock - Whether to update stock (required)
 * @param {Array} data.items - Return items
 * @param {string} data.items[].barcodeId - Barcode ID
 * @param {number} data.items[].returnQty - Return quantity
 * @param {number} data.items[].returnPrice - Return price
 * @param {string} [data.remarks] - Remarks
 */
export const createSalesReturn = async (data) => {
    const response = await apiClient.post('/sales-returns', data);
    return response.data;
};

/**
 * Get print payload for sales return.
 */
export const printSalesReturn = async (id) => {
    const response = await apiClient.post(`/sales-returns/${id}/print`);
    return response.data;
};

export const salesReturnApi = {
    getSalesReturns,
    getSalesReturnById,
    getReturnsByInvoice,
    createSalesReturn,
    printSalesReturn
};

export default salesReturnApi;
