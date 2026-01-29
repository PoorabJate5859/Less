/**
 * Report API Service
 * READ-ONLY reporting endpoints.
 * 
 * SYSTEM LOCK:
 * - NO data mutation
 * - All data derived via aggregation
 */

import apiClient from './client';

// Helper to format date params
const formatDates = (params) => {
    const result = { ...params };
    if (result.startDate) result.startDate = new Date(result.startDate).toISOString();
    if (result.endDate) result.endDate = new Date(result.endDate).toISOString();
    if (result.date) result.date = new Date(result.date).toISOString();
    return result;
};

// ==================== DASHBOARD ====================

/**
 * Get dashboard summary.
 */
export const getDashboard = async () => {
    const response = await apiClient.get('/reports/dashboard');
    return response.data;
};

// ==================== SALES REPORTS ====================

/**
 * Get daily sales summary.
 */
export const getSalesDaily = async (params = {}) => {
    const response = await apiClient.get('/reports/sales/daily', { params: formatDates(params) });
    return response.data;
};

/**
 * Get sales by date range.
 */
export const getSalesRange = async (params = {}) => {
    const response = await apiClient.get('/reports/sales/range', { params: formatDates(params) });
    return response.data;
};

/**
 * Get sales by product.
 */
export const getSalesByProduct = async (params = {}) => {
    const response = await apiClient.get('/reports/sales/by-product', { params: formatDates(params) });
    return response.data;
};

/**
 * Get sales by color.
 */
export const getSalesByColor = async (params = {}) => {
    const response = await apiClient.get('/reports/sales/by-color', { params: formatDates(params) });
    return response.data;
};

/**
 * Get sales by customer.
 */
export const getSalesByCustomer = async (params = {}) => {
    const response = await apiClient.get('/reports/sales/by-customer', { params: formatDates(params) });
    return response.data;
};

// ==================== PURCHASE REPORTS ====================

/**
 * Get purchases by date range.
 */
export const getPurchasesRange = async (params = {}) => {
    const response = await apiClient.get('/reports/purchases/range', { params: formatDates(params) });
    return response.data;
};

/**
 * Get purchases by supplier.
 */
export const getPurchasesBySupplier = async (params = {}) => {
    const response = await apiClient.get('/reports/purchases/by-supplier', { params: formatDates(params) });
    return response.data;
};

// ==================== STOCK REPORTS ====================

/**
 * Get current stock balance.
 */
export const getCurrentStock = async (params = {}) => {
    const response = await apiClient.get('/reports/stock/current', { params });
    return response.data;
};

/**
 * Get stock movement report (Admin only).
 */
export const getStockMovement = async (params = {}) => {
    const response = await apiClient.get('/reports/stock/movement', { params: formatDates(params) });
    return response.data;
};

/**
 * Get warehouse stock summary.
 */
export const getWarehouseStockSummary = async () => {
    const response = await apiClient.get('/reports/stock/warehouse-summary');
    return response.data;
};

// ==================== EXPENSE REPORTS ====================

/**
 * Get expense summary by category.
 */
export const getExpenseSummary = async (params = {}) => {
    const response = await apiClient.get('/reports/expenses/summary', { params: formatDates(params) });
    return response.data;
};

// ==================== AUDIT REPORTS (Admin only) ====================

/**
 * Get user activity summary (Admin only).
 */
export const getActivitySummary = async (params = {}) => {
    const response = await apiClient.get('/reports/audit/activity', { params: formatDates(params) });
    return response.data;
};

/**
 * Get action-wise counts (Admin only).
 */
export const getActionCounts = async (params = {}) => {
    const response = await apiClient.get('/reports/audit/actions', { params: formatDates(params) });
    return response.data;
};

export const reportApi = {
    getDashboard,
    getSalesDaily,
    getSalesRange,
    getSalesByProduct,
    getSalesByColor,
    getSalesByCustomer,
    getPurchasesRange,
    getPurchasesBySupplier,
    getCurrentStock,
    getStockMovement,
    getWarehouseStockSummary,
    getExpenseSummary,
    getActivitySummary,
    getActionCounts
};

export default reportApi;
