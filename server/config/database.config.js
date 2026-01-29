/**
 * Database Configuration
 * MongoDB connection settings for the Barcode-Based Inventory System.
 */

module.exports = {
    // MongoDB connection URI
    // Development: Uses local MongoDB or MongoDB Atlas
    // Production: Should use environment variable
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/barcode_inventory',

    // Connection options
    options: {
        // Mongoose 6+ no longer requires these, but kept for clarity
        // useNewUrlParser: true,
        // useUnifiedTopology: true,
        // useCreateIndex: true,

        // Connection pool settings
        maxPoolSize: 10,

        // Timeouts
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,

        // Auto-index in development only
        autoIndex: process.env.NODE_ENV !== 'production'
    },

    // Database name (if not specified in URI)
    dbName: 'barcode_inventory'
};
