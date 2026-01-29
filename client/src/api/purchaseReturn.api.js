/**
 * Purchase Return API Service
 * 
 * CRITICAL RULES:
 * - Original purchase is READ-ONLY
 * - updateStock flag is REQUIRED
 * - All items need barcodeId
 */

import apiClient from './client';

/**
 * Get list of purchase returns.
 */
export const getPurchaseReturns = async (params = {}) => {
    const queryParams = { ...params };
    if (queryParams.startDate) queryParams.startDate = new Date(queryParams.startDate).toISOString();
    if (queryParams.endDate) queryParams.endDate = new Date(queryParams.endDate).toISOString();

    const response = await apiClient.get('/purchase-returns', { params: queryParams });
    return response.data;
};

/**
 * Get purchase return by ID.
 */
export const getPurchaseReturnById = async (id) => {
    const response = await apiClient.get(`/purchase-returns/${id}`);
    return response.data;
};

/**
 * Get returns for a specific purchase bill.
 */
export const getReturnsByPurchase = async (purchaseId) => {
    const response = await apiClient.get(`/purchase-returns/by-purchase/${purchaseId}`);
    return response.data;
};

/**
 * Create purchase return.
 * @param {Object} data - Return data
 * @param {string} data.originalPurchaseId - Original purchase ID (required)
 * @param {boolean} data.updateStock - Whether to update stock (required)
 * @param {Array} data.items - Return items
 * @param {string} data.items[].barcodeId - Barcode ID
 * @param {number} data.items[].returnQty - Return quantity
 * @param {number} data.items[].returnPrice - Return price
 * @param {string} [data.remarks] - Remarks
 */
export const createPurchaseReturn = async (data) => {
    const response = await apiClient.post('/purchase-returns', data);
    return response.data;
};

/**
 * Get print payload for purchase return.
 */
export const printPurchaseReturn = async (id) => {
    const response = await apiClient.post(`/purchase-returns/${id}/print`);
    return response.data;
};

export const purchaseReturnApi = {
    getPurchaseReturns,
    getPurchaseReturnById,
    getReturnsByPurchase,
    createPurchaseReturn,
    printPurchaseReturn
};

export default purchaseReturnApi;
