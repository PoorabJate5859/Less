/**
 * Purchase API Service
 * Purchase bill operations.
 * 
 * CRITICAL RULES:
 * - Purchases are barcode-driven (items require barcodeId)
 * - BarcodeValue is NEVER exposed
 * - Stock validation done by backend
 */

import apiClient from './client';

/**
 * Get list of purchase bills.
 * @param {Object} params - Query parameters
 */
export const getPurchases = async (params = {}) => {
    const queryParams = { ...params };
    if (queryParams.startDate) queryParams.startDate = new Date(queryParams.startDate).toISOString();
    if (queryParams.endDate) queryParams.endDate = new Date(queryParams.endDate).toISOString();

    const response = await apiClient.get('/purchases', { params: queryParams });
    return response.data;
};

/**
 * Get purchase bill by ID.
 */
export const getPurchaseById = async (id) => {
    const response = await apiClient.get(`/purchases/${id}`);
    return response.data;
};

/**
 * Create new purchase bill.
 * @param {Object} data - Purchase data
 * @param {string} data.warehouseId - Warehouse ID (required)
 * @param {string} [data.supplierId] - Supplier ID (optional)
 * @param {string} [data.supplierName] - Supplier name
 * @param {string} [data.supplierInvoiceNumber] - Supplier's invoice number
 * @param {Array} data.items - Purchase items
 * @param {string} data.items[].barcodeId - Barcode ID (required)
 * @param {number} data.items[].quantity - Quantity (min 1)
 * @param {number} data.items[].unitCost - Unit cost
 */
export const createPurchase = async (data) => {
    const response = await apiClient.post('/purchases', data);
    return response.data;
};

/**
 * Update purchase bill.
 */
export const updatePurchase = async (id, data) => {
    const response = await apiClient.put(`/purchases/${id}`, data);
    return response.data;
};

/**
 * Cancel purchase bill.
 */
export const cancelPurchase = async (id, updateStock = true) => {
    const response = await apiClient.delete(`/purchases/${id}`, {
        data: { updateStock }
    });
    return response.data;
};

/**
 * Get print payload for purchase bill.
 */
export const printPurchase = async (id) => {
    const response = await apiClient.post(`/purchases/${id}/print`);
    return response.data;
};

/**
 * Get returnable items for a purchase bill.
 */
export const getReturnableItems = async (id) => {
    const response = await apiClient.get(`/purchases/${id}/returnable-items`);
    return response.data;
};

export const purchaseApi = {
    getPurchases,
    getPurchaseById,
    createPurchase,
    updatePurchase,
    cancelPurchase,
    printPurchase,
    getReturnableItems
};

export default purchaseApi;
