/**
 * Services Index File
 * Central export for all business logic services.
 */

const AuthService = require('./auth.service');
const BarcodeService = require('./barcode.service');
const StockService = require('./stock.service');
const InvoiceNumberService = require('./invoiceNumber.service');
const SalesService = require('./sales.service');
const PurchaseService = require('./purchase.service');
const SalesReturnService = require('./salesReturn.service');
const PurchaseReturnService = require('./purchaseReturn.service');

module.exports = {
    AuthService,
    BarcodeService,
    StockService,
    InvoiceNumberService,
    SalesService,
    PurchaseService,
    SalesReturnService,
    PurchaseReturnService
};
