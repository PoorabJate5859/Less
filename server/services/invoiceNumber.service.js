/**
 * Invoice Number Service
 * Handles auto-generation of invoice/bill numbers.
 * 
 * Format: PREFIX-YYYYMMDD-XXXX
 * Examples: INV-20260126-0001, PUR-20260126-0001
 */

const mongoose = require('mongoose');
const appConfig = require('../config/app.config');

// In-memory counter cache (reset daily)
const counterCache = new Map();

class InvoiceNumberService {
    /**
     * Get today's date string in YYYYMMDD format.
     * @returns {string} Date string
     */
    static getDateString() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}${month}${day}`;
    }

    /**
     * Get cache key for counter.
     * @param {string} prefix - Invoice prefix
     * @param {string} dateStr - Date string
     * @returns {string} Cache key
     */
    static getCacheKey(prefix, dateStr) {
        return `${prefix}-${dateStr}`;
    }

    /**
     * Generate next invoice number.
     * @param {string} type - Type of invoice (sales, purchase, salesReturn, etc.)
     * @param {Object} Model - Mongoose model to check existing numbers
     * @param {string} fieldName - Field name that stores the number
     * @returns {Promise<string>} Generated invoice number
     */
    static async generateNumber(type, Model, fieldName) {
        const prefix = appConfig.invoiceFormats[type];
        if (!prefix) {
            throw new Error(`Unknown invoice type: ${type}`);
        }

        const dateStr = this.getDateString();
        const cacheKey = this.getCacheKey(prefix, dateStr);

        // Check cache first
        let counter = counterCache.get(cacheKey);

        if (!counter) {
            // Find highest number for today
            const pattern = `${prefix}-${dateStr}-`;
            const regex = new RegExp(`^${pattern}\\d{4}$`);

            const lastDoc = await Model.findOne({
                [fieldName]: regex
            }).sort({ [fieldName]: -1 });

            if (lastDoc) {
                const lastNumber = lastDoc[fieldName];
                const lastSeq = parseInt(lastNumber.split('-')[2], 10);
                counter = lastSeq + 1;
            } else {
                counter = 1;
            }
        } else {
            counter++;
        }

        // Update cache
        counterCache.set(cacheKey, counter);

        // Format: PREFIX-YYYYMMDD-XXXX
        const sequence = String(counter).padStart(4, '0');
        return `${prefix}-${dateStr}-${sequence}`;
    }

    /**
     * Generate sales invoice number.
     * @param {Object} InvoiceModel - Invoice model
     * @returns {Promise<string>} Invoice number
     */
    static async generateSalesInvoiceNumber(InvoiceModel) {
        return await this.generateNumber('sales', InvoiceModel, 'invoiceNumber');
    }

    /**
     * Generate purchase bill number.
     * @param {Object} PurchaseBillModel - PurchaseBill model
     * @returns {Promise<string>} Purchase number
     */
    static async generatePurchaseNumber(PurchaseBillModel) {
        return await this.generateNumber('purchase', PurchaseBillModel, 'purchaseNumber');
    }

    /**
     * Generate sales return number.
     * @param {Object} SalesReturnModel - SalesReturn model
     * @returns {Promise<string>} Sales return number
     */
    static async generateSalesReturnNumber(SalesReturnModel) {
        return await this.generateNumber('salesReturn', SalesReturnModel, 'salesReturnNumber');
    }

    /**
     * Generate purchase return number.
     * @param {Object} PurchaseReturnModel - PurchaseReturn model
     * @returns {Promise<string>} Purchase return number
     */
    static async generatePurchaseReturnNumber(PurchaseReturnModel) {
        return await this.generateNumber('purchaseReturn', PurchaseReturnModel, 'purchaseReturnNumber');
    }

    /**
     * Generate expense number.
     * @param {Object} ExpenseModel - Expense model
     * @returns {Promise<string>} Expense number
     */
    static async generateExpenseNumber(ExpenseModel) {
        return await this.generateNumber('expense', ExpenseModel, 'expenseNumber');
    }

    /**
     * Clear counter cache (call at midnight or on server restart).
     */
    static clearCache() {
        counterCache.clear();
    }
}

module.exports = InvoiceNumberService;
