/**
 * Warehouse API Service
 * Warehouse data retrieval via report endpoint.
 * 
 * NOTE: Dedicated warehouse routes are not enabled in backend.
 * Using report endpoint for warehouse summary.
 */

import apiClient from './client';

/**
 * Get warehouse summary with stock counts.
 * Returns list of warehouses with their stock totals.
 */
export const getWarehouseSummary = async () => {
    const response = await apiClient.get('/reports/stock/warehouse-summary');
    return response.data;
};

/**
 * Get current stock report (can filter by warehouse/category).
 * @param {Object} options - Query options
 * @param {string} [options.warehouseId] - Filter by warehouse
 * @param {string} [options.categoryId] - Filter by category
 * @param {boolean} [options.lowStockOnly] - Only show low stock
 * @param {number} [options.limit=100] - Max results
 */
export const getCurrentStock = async (options = {}) => {
    const response = await apiClient.get('/reports/stock/current', { params: options });
    return response.data;
};

export const warehouseApi = {
    getWarehouseSummary,
    getCurrentStock
};

export default warehouseApi;
