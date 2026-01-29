/**
 * Expense API Service
 * 
 * CRITICAL RULES:
 * - Expense NEVER affects stock
 * - Expense NEVER uses barcodeId
 * - Pure financial tracking
 */

import apiClient from './client';

/**
 * Get list of expenses.
 */
export const getExpenses = async (params = {}) => {
    const queryParams = { ...params };
    if (queryParams.startDate) queryParams.startDate = new Date(queryParams.startDate).toISOString();
    if (queryParams.endDate) queryParams.endDate = new Date(queryParams.endDate).toISOString();

    const response = await apiClient.get('/expenses', { params: queryParams });
    return response.data;
};

/**
 * Get expense by ID.
 */
export const getExpenseById = async (id) => {
    const response = await apiClient.get(`/expenses/${id}`);
    return response.data;
};

/**
 * Get expense summary by category.
 */
export const getExpenseSummary = async (params = {}) => {
    const queryParams = { ...params };
    if (queryParams.startDate) queryParams.startDate = new Date(queryParams.startDate).toISOString();
    if (queryParams.endDate) queryParams.endDate = new Date(queryParams.endDate).toISOString();

    const response = await apiClient.get('/expenses/summary', { params: queryParams });
    return response.data;
};

/**
 * Create new expense.
 * @param {Object} data - Expense data
 * @param {string} data.expenseCategory - Category (required)
 * @param {string} data.description - Description (required)
 * @param {number} data.amount - Amount (required, positive)
 * @param {string} [data.expenseDate] - Date of expense
 * @param {string} [data.paymentMethod] - CASH, BANK, UPI, CARD
 * @param {string} [data.vendorName] - Vendor name
 * @param {string} [data.receiptNumber] - Receipt number
 * @param {string} [data.warehouseId] - Warehouse ID
 * @param {string} [data.notes] - Notes
 */
export const createExpense = async (data) => {
    const response = await apiClient.post('/expenses', data);
    return response.data;
};

/**
 * Update expense.
 */
export const updateExpense = async (id, data) => {
    const response = await apiClient.put(`/expenses/${id}`, data);
    return response.data;
};

/**
 * Delete (cancel) expense.
 */
export const deleteExpense = async (id) => {
    const response = await apiClient.delete(`/expenses/${id}`);
    return response.data;
};

/**
 * Get print payload for expense.
 */
export const printExpense = async (id) => {
    const response = await apiClient.post(`/expenses/${id}/print`);
    return response.data;
};

export const expenseApi = {
    getExpenses,
    getExpenseById,
    getExpenseSummary,
    createExpense,
    updateExpense,
    deleteExpense,
    printExpense
};

export default expenseApi;
