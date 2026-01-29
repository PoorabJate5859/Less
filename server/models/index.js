/**
 * Models Index File
 * Central export for all Mongoose models.
 * 
 * COLOR-BASED BARCODE SYSTEM:
 * - Barcode exists ONLY at COLOR level
 * - Product/Item NEVER has a barcode
 * - All stock operations are barcode-driven
 * - StockLedger is the SINGLE SOURCE OF TRUTH
 */

const User = require('./user.model');
const Employee = require('./employee.model');
const Category = require('./category.model');
const Item = require('./item.model');
const Color = require('./color.model');
const Barcode = require('./barcode.model');
const Warehouse = require('./warehouse.model');
const StockLedger = require('./stockLedger.model');
const Invoice = require('./invoice.model');
const InvoiceItem = require('./invoiceItem.model');
const PurchaseBill = require('./purchaseBill.model');
const PurchaseBillItem = require('./purchaseBillItem.model');
const Supplier = require('./supplier.model');
const Customer = require('./customer.model');
const Expense = require('./expense.model');
const SalesReturn = require('./salesReturn.model');
const SalesReturnItem = require('./salesReturnItem.model');
const PurchaseReturn = require('./purchaseReturn.model');
const PurchaseReturnItem = require('./purchaseReturnItem.model');
const ActivityLog = require('./activityLog.model');

module.exports = {
    // Authentication & Users
    User,
    Employee,

    // Master Data
    Category,      // Classification only - NO stock/barcode/ledger impact
    Item,          // Logical group - NO barcode
    Color,         // Barcode is at COLOR level
    Barcode,       // One Color = One Barcode (1:1)
    Warehouse,

    // Stock Management
    StockLedger,   // SINGLE SOURCE OF TRUTH for inventory

    // Sales
    Invoice,
    InvoiceItem,
    Customer,
    SalesReturn,
    SalesReturnItem,

    // Purchase
    PurchaseBill,
    PurchaseBillItem,
    Supplier,
    PurchaseReturn,
    PurchaseReturnItem,

    // Finance
    Expense,       // NO stock impact

    // Audit
    ActivityLog
};
