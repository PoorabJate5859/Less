/**
 * Stock API Service
 * Stock viewing and Admin-only adjustments.
 * 
 * CRITICAL RULES:
 * - Stock is READ-ONLY except Admin adjustments
 * - BarcodeValue is NEVER exposed
 * - All stock is derived from backend
 */

import apiClient from './client';

/**
 * Get stock for a specific barcode.
 * @param {string} barcodeId - Barcode ID
 * @param {string} [warehouseId] - Optional warehouse filter
 */
export const getStockByBarcode = async (barcodeId, warehouseId = null) => {
    const params = {};
    if (warehouseId) params.warehouseId = warehouseId;

    const response = await apiClient.get(`/stock/by-barcode/${barcodeId}`, { params });
    return response.data;
};

/**
 * Get stock summary for all colors of a product.
 * @param {string} productId - Product ID
 * @param {string} [warehouseId] - Optional warehouse filter
 */
export const getStockByProduct = async (productId, warehouseId = null) => {
    const params = {};
    if (warehouseId) params.warehouseId = warehouseId;

    const response = await apiClient.get(`/stock/by-product/${productId}`, { params });
    return response.data;
};

/**
 * Get stock ledger entries (paginated).
 * @param {Object} filters - Filter options
 * @param {string} [filters.barcodeId] - Filter by barcode
 * @param {string} [filters.warehouseId] - Filter by warehouse
 * @param {string} [filters.transactionType] - Filter by type
 * @param {Date} [filters.startDate] - Start date
 * @param {Date} [filters.endDate] - End date
 * @param {number} [filters.limit=50] - Items per page
 * @param {number} [filters.skip=0] - Skip count
 */
export const getStockLedger = async (filters = {}) => {
    const params = { ...filters };

    // Convert dates to ISO strings
    if (params.startDate) params.startDate = new Date(params.startDate).toISOString();
    if (params.endDate) params.endDate = new Date(params.endDate).toISOString();

    const response = await apiClient.get('/stock/ledger', { params });
    return response.data;
};

/**
 * Get items with low stock.
 * @param {Object} options - Query options
 * @param {number} [options.threshold=10] - Stock threshold
 * @param {string} [options.warehouseId] - Filter by warehouse
 * @param {number} [options.limit=50] - Max results
 */
export const getLowStockAlerts = async (options = {}) => {
    const response = await apiClient.get('/stock/low-stock', { params: options });
    return response.data;
};

/**
 * Manual stock adjustment (Admin only).
 * @param {Object} data - Adjustment data
 * @param {string} data.barcodeId - Barcode to adjust
 * @param {string} data.warehouseId - Warehouse ID
 * @param {number} data.newQuantity - New stock quantity
 * @param {string} data.reason - Reason for adjustment (min 5 chars)
 */
export const adjustStock = async (data) => {
    const response = await apiClient.post('/stock/adjustment', data);
    return response.data;
};

export const stockApi = {
    getStockByBarcode,
    getStockByProduct,
    getStockLedger,
    getLowStockAlerts,
    adjustStock
};

export default stockApi;
