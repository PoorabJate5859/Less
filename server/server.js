/**
 * Express Server Entry Point
 * Barcode-Based Inventory & Billing System
 * 
 * COLOR-BASED BARCODE SYSTEM:
 * - Barcode exists ONLY at COLOR level
 * - All stock operations are barcode-driven
 * - StockLedger is the SINGLE SOURCE OF TRUTH
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { connectDB } = require('./utils/database');
const appConfig = require('./config/app.config');
const { extractClientInfo } = require('./middleware');

// Initialize Express
const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(extractClientInfo);

// NoSQL injection sanitization middleware
const sanitizeInput = (obj) => {
    if (typeof obj !== 'object' || obj === null) return obj;
    for (const key of Object.keys(obj)) {
        if (key.startsWith('$')) {
            delete obj[key]; // Remove MongoDB operators from user input
        } else if (typeof obj[key] === 'object') {
            sanitizeInput(obj[key]);
        }
    }
    return obj;
};

app.use((req, res, next) => {
    if (req.body) req.body = sanitizeInput(req.body);
    if (req.query) req.query = sanitizeInput(req.query);
    if (req.params) req.params = sanitizeInput(req.params);
    next();
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        environment: appConfig.server.env
    });
});

// API Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/categories', require('./routes/category.routes'));
app.use('/api/products', require('./routes/product.routes'));
app.use('/api/colors', require('./routes/color.routes'));
app.use('/api/products/:productId/colors', require('./routes/color.routes'));
app.use('/api/barcodes', require('./routes/barcode.routes'));
// app.use('/api/warehouses', require('./routes/warehouse.routes'));
app.use('/api/stock', require('./routes/stock.routes'));
app.use('/api/sales', require('./routes/sales.routes'));
app.use('/api/purchases', require('./routes/purchase.routes'));
app.use('/api/sales-returns', require('./routes/salesReturn.routes'));
app.use('/api/purchase-returns', require('./routes/purchaseReturn.routes'));
app.use('/api/expenses', require('./routes/expense.routes'));
app.use('/api/suppliers', require('./routes/supplier.routes'));
app.use('/api/customers', require('./routes/customer.routes'));
// app.use('/api/employees', require('./routes/employee.routes'));
app.use('/api/reports', require('./routes/report.routes'));
// app.use('/api/reports', require('./routes/report.routes'));

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Endpoint not found'
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Error:', err);

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        return res.status(400).json({
            success: false,
            message: 'Validation error',
            errors: Object.values(err.errors).map(e => ({
                field: e.path,
                message: e.message
            }))
        });
    }

    // Mongoose duplicate key error
    if (err.code === 11000) {
        const field = Object.keys(err.keyPattern)[0];
        return res.status(400).json({
            success: false,
            message: `${field} already exists`
        });
    }

    // Default error
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error'
    });
});

// Start server
const PORT = appConfig.server.port;
app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════╗
║     Barcode-Based Inventory & Billing System           ║
║     Server running on port ${PORT}                         ║
║     Environment: ${appConfig.server.env.padEnd(38)}║
╚════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;
