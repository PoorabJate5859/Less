/**
 * Customer Controller
 * Customer management and sales history.
 * 
 * CRITICAL RULES:
 * - Customer is a PARTY entity
 * - NO stock/ledger/barcode impact
 * - Due amount is DERIVED from sales invoices
 */

const Customer = require('../models/customer.model');
const Invoice = require('../models/invoice.model');
const SalesReturn = require('../models/salesReturn.model');
const { logActivity } = require('../middleware');

/**
 * POST /api/customers
 * Create new customer.
 */
const createCustomer = async (req, res, next) => {
    try {
        const { customerName, phone, email, address, gstNumber, notes } = req.body;

        const customer = new Customer({
            customerName,
            phone,
            email,
            address,
            gstNumber,
            notes,
            isActive: true,
            createdBy: req.user.userId
        });

        await customer.save();

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'CREATE_CUSTOMER',
            entityType: 'Customer',
            entityId: customer._id,
            newValue: { customerName },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.status(201).json({
            success: true,
            message: 'Customer created successfully',
            data: customer
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/customers
 * List customers.
 */
const getCustomers = async (req, res, next) => {
    try {
        const { search, includeInactive, limit = 50, skip = 0 } = req.query;

        const query = {};
        if (includeInactive !== 'true') query.isActive = true;
        if (search) {
            query.$or = [
                { customerName: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } }
            ];
        }

        const customers = await Customer.find(query)
            .sort({ customerName: 1 })
            .skip(parseInt(skip))
            .limit(parseInt(limit));

        const total = await Customer.countDocuments(query);

        res.json({
            success: true,
            data: customers,
            pagination: { total, limit: parseInt(limit), skip: parseInt(skip) }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/customers/:id
 * Get customer details.
 */
const getCustomerById = async (req, res, next) => {
    try {
        const customer = await Customer.findById(req.params.id);

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }

        res.json({
            success: true,
            data: customer
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /api/customers/:id
 * Update customer.
 */
const updateCustomer = async (req, res, next) => {
    try {
        const { customerName, phone, email, address, gstNumber, notes } = req.body;

        const customer = await Customer.findById(req.params.id);
        if (!customer) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }

        if (customerName) customer.customerName = customerName;
        if (phone !== undefined) customer.phone = phone;
        if (email !== undefined) customer.email = email;
        if (address !== undefined) customer.address = address;
        if (gstNumber !== undefined) customer.gstNumber = gstNumber;
        if (notes !== undefined) customer.notes = notes;

        await customer.save();

        res.json({
            success: true,
            message: 'Customer updated successfully',
            data: customer
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PATCH /api/customers/:id/disable
 * Soft disable customer.
 */
const disableCustomer = async (req, res, next) => {
    try {
        const customer = await Customer.findByIdAndUpdate(
            req.params.id,
            { isActive: false },
            { new: true }
        );

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }

        res.json({
            success: true,
            message: 'Customer disabled successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/customers/:id/sales
 * Get customer sales history.
 */
const getCustomerSales = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { startDate, endDate, limit = 20, skip = 0 } = req.query;

        const query = { customerId: id, status: { $ne: 'CANCELLED' } };
        if (startDate || endDate) {
            query.invoiceDate = {};
            if (startDate) query.invoiceDate.$gte = new Date(startDate);
            if (endDate) query.invoiceDate.$lte = new Date(endDate);
        }

        const sales = await Invoice.find(query)
            .sort({ invoiceDate: -1 })
            .skip(parseInt(skip))
            .limit(parseInt(limit))
            .select('invoiceNumber invoiceDate grandTotal paymentStatus');

        const total = await Invoice.countDocuments(query);

        res.json({
            success: true,
            data: sales,
            pagination: { total, limit: parseInt(limit), skip: parseInt(skip) }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/customers/:id/dues
 * Get customer due amount (derived).
 */
const getCustomerDues = async (req, res, next) => {
    try {
        const { id } = req.params;

        // Calculate total sales
        const salesAgg = await Invoice.aggregate([
            { $match: { customerId: new require('mongoose').Types.ObjectId(id), status: 'ACTIVE' } },
            { $group: { _id: null, total: { $sum: '$grandTotal' }, paid: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, '$grandTotal', 0] } } } }
        ]);

        // Calculate total returns
        const returnAgg = await SalesReturn.aggregate([
            { $match: { customerId: new require('mongoose').Types.ObjectId(id), status: 'COMPLETED' } },
            { $group: { _id: null, total: { $sum: '$totalReturnAmount' } } }
        ]);

        const totalSales = salesAgg[0]?.total || 0;
        const totalPaid = salesAgg[0]?.paid || 0;
        const totalReturns = returnAgg[0]?.total || 0;
        const dueAmount = totalSales - totalPaid - totalReturns;

        res.json({
            success: true,
            data: {
                customerId: id,
                totalSales,
                totalPaid,
                totalReturns,
                dueAmount: Math.max(0, dueAmount)
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createCustomer,
    getCustomers,
    getCustomerById,
    updateCustomer,
    disableCustomer,
    getCustomerSales,
    getCustomerDues
};
