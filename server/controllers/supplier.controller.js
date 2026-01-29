/**
 * Supplier Controller
 * Supplier management and purchase history.
 * 
 * CRITICAL RULES:
 * - Supplier is a PARTY entity
 * - NO stock/ledger/barcode impact
 * - Due amount is DERIVED from purchase bills
 */

const Supplier = require('../models/supplier.model');
const PurchaseBill = require('../models/purchaseBill.model');
const PurchaseReturn = require('../models/purchaseReturn.model');
const { logActivity } = require('../middleware');

/**
 * POST /api/suppliers
 * Create new supplier.
 */
const createSupplier = async (req, res, next) => {
    try {
        const { supplierName, contactPerson, phone, email, address, gstNumber, notes } = req.body;

        const supplier = new Supplier({
            supplierName,
            contactPerson,
            phone,
            email,
            address,
            gstNumber,
            notes,
            isActive: true,
            createdBy: req.user.userId
        });

        await supplier.save();

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'CREATE_SUPPLIER',
            entityType: 'Supplier',
            entityId: supplier._id,
            newValue: { supplierName },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.status(201).json({
            success: true,
            message: 'Supplier created successfully',
            data: supplier
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/suppliers
 * List suppliers.
 */
const getSuppliers = async (req, res, next) => {
    try {
        const { search, includeInactive, limit = 50, skip = 0 } = req.query;

        const query = {};
        if (includeInactive !== 'true') query.isActive = true;
        if (search) {
            query.$or = [
                { supplierName: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } }
            ];
        }

        const suppliers = await Supplier.find(query)
            .sort({ supplierName: 1 })
            .skip(parseInt(skip))
            .limit(parseInt(limit));

        const total = await Supplier.countDocuments(query);

        res.json({
            success: true,
            data: suppliers,
            pagination: { total, limit: parseInt(limit), skip: parseInt(skip) }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/suppliers/:id
 * Get supplier details.
 */
const getSupplierById = async (req, res, next) => {
    try {
        const supplier = await Supplier.findById(req.params.id);

        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        res.json({
            success: true,
            data: supplier
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /api/suppliers/:id
 * Update supplier.
 */
const updateSupplier = async (req, res, next) => {
    try {
        const { supplierName, contactPerson, phone, email, address, gstNumber, notes } = req.body;

        const supplier = await Supplier.findById(req.params.id);
        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        if (supplierName) supplier.supplierName = supplierName;
        if (contactPerson !== undefined) supplier.contactPerson = contactPerson;
        if (phone !== undefined) supplier.phone = phone;
        if (email !== undefined) supplier.email = email;
        if (address !== undefined) supplier.address = address;
        if (gstNumber !== undefined) supplier.gstNumber = gstNumber;
        if (notes !== undefined) supplier.notes = notes;

        await supplier.save();

        res.json({
            success: true,
            message: 'Supplier updated successfully',
            data: supplier
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PATCH /api/suppliers/:id/disable
 * Soft disable supplier.
 */
const disableSupplier = async (req, res, next) => {
    try {
        const supplier = await Supplier.findByIdAndUpdate(
            req.params.id,
            { isActive: false },
            { new: true }
        );

        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        res.json({
            success: true,
            message: 'Supplier disabled successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/suppliers/:id/purchases
 * Get supplier purchase history.
 */
const getSupplierPurchases = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { startDate, endDate, limit = 20, skip = 0 } = req.query;

        const query = { supplierId: id, status: { $ne: 'CANCELLED' } };
        if (startDate || endDate) {
            query.purchaseDate = {};
            if (startDate) query.purchaseDate.$gte = new Date(startDate);
            if (endDate) query.purchaseDate.$lte = new Date(endDate);
        }

        const purchases = await PurchaseBill.find(query)
            .sort({ purchaseDate: -1 })
            .skip(parseInt(skip))
            .limit(parseInt(limit))
            .select('purchaseNumber purchaseDate grandTotal paymentStatus');

        const total = await PurchaseBill.countDocuments(query);

        res.json({
            success: true,
            data: purchases,
            pagination: { total, limit: parseInt(limit), skip: parseInt(skip) }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/suppliers/:id/dues
 * Get supplier due amount (derived).
 */
const getSupplierDues = async (req, res, next) => {
    try {
        const { id } = req.params;

        // Calculate total purchases
        const purchaseAgg = await PurchaseBill.aggregate([
            { $match: { supplierId: new require('mongoose').Types.ObjectId(id), status: 'ACTIVE' } },
            { $group: { _id: null, total: { $sum: '$grandTotal' }, paid: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, '$grandTotal', 0] } } } }
        ]);

        // Calculate total returns
        const returnAgg = await PurchaseReturn.aggregate([
            { $match: { supplierId: new require('mongoose').Types.ObjectId(id), status: 'COMPLETED' } },
            { $group: { _id: null, total: { $sum: '$totalReturnAmount' } } }
        ]);

        const totalPurchases = purchaseAgg[0]?.total || 0;
        const totalPaid = purchaseAgg[0]?.paid || 0;
        const totalReturns = returnAgg[0]?.total || 0;
        const dueAmount = totalPurchases - totalPaid - totalReturns;

        res.json({
            success: true,
            data: {
                supplierId: id,
                totalPurchases,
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
    createSupplier,
    getSuppliers,
    getSupplierById,
    updateSupplier,
    disableSupplier,
    getSupplierPurchases,
    getSupplierDues
};
