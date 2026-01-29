/**
 * Application Configuration
 * Core application constants and settings.
 */

module.exports = {
    // JWT Settings
    jwt: {
        secret: process.env.JWT_SECRET || 'your-super-secret-key-change-in-production',
        expiresIn: process.env.JWT_EXPIRES_IN || '24h',
        refreshExpiresIn: '7d'
    },

    // Server Settings
    server: {
        port: process.env.PORT || 3000,
        env: process.env.NODE_ENV || 'development'
    },

    // Pagination defaults
    pagination: {
        defaultLimit: 20,
        maxLimit: 100
    },

    // User roles
    roles: {
        ADMIN: 'admin',
        STAFF: 'staff'
    },

    // Invoice number formats
    invoiceFormats: {
        sales: 'INV',       // INV-YYYYMMDD-XXXX
        purchase: 'PUR',    // PUR-YYYYMMDD-XXXX
        salesReturn: 'SRT', // SRT-YYYYMMDD-XXXX
        purchaseReturn: 'PRT', // PRT-YYYYMMDD-XXXX
        expense: 'EXP'      // EXP-YYYYMMDD-XXXX
    },

    // Stock transaction types
    stockTransactionTypes: {
        IN: 'IN',
        OUT: 'OUT',
        ADJUSTMENT: 'ADJUSTMENT',
        TRANSFER_IN: 'TRANSFER_IN',
        TRANSFER_OUT: 'TRANSFER_OUT',
        SALE: 'SALE',
        PURCHASE: 'PURCHASE',
        SALES_RETURN: 'SALES_RETURN',
        PURCHASE_RETURN: 'PURCHASE_RETURN'
    },

    // Reference types for stock ledger
    referenceTypes: {
        MANUAL: 'MANUAL',
        INVOICE: 'INVOICE',
        RETURN: 'RETURN',
        TRANSFER: 'TRANSFER',
        PURCHASE: 'PURCHASE'
    }
};
