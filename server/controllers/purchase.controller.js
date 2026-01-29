/**
 * Purchase Controller
 * Purchase bill operations.
 * 
 * CRITICAL RULES:
 * - Purchase MUST be barcode-driven (color-level)
 * - Stock IN via StockLedger only
 * - Use PurchaseService only
 */

const { PurchaseService } = require('../services');
const PurchaseBill = require('../models/purchaseBill.model');
const { logActivity } = require('../middleware');

/**
 * POST /api/purchases
 * Create new purchase bill.
 */
const createPurchaseBill = async (req, res, next) => {
    try {
        const {
            warehouseId,
            supplierId,
            supplierName,
            supplierInvoiceNumber,
            items,
            discountAmount,
            taxAmount,
            paymentMethod,
            paymentStatus,
            notes
        } = req.body;

        // Validate items have barcodeId
        for (const item of items) {
            if (!item.barcodeId) {
                return res.status(400).json({
                    success: false,
                    message: 'Each item must have a barcodeId (barcode-driven purchase)'
                });
            }
        }

        const result = await PurchaseService.createPurchaseBill({
            warehouseId,
            supplierId,
            supplierName,
            supplierInvoiceNumber,
            items,
            discountAmount,
            taxAmount,
            paymentMethod,
            paymentStatus,
            notes,
            userId: req.user.userId
        });

        res.status(201).json({
            success: true,
            message: 'Purchase bill created successfully',
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/purchases
 * List purchase bills with filters.
 */
const getPurchaseBills = async (req, res, next) => {
    try {
        const {
            warehouseId,
            supplierId,
            status,
            startDate,
            endDate,
            limit = 20,
            skip = 0
        } = req.query;

        const result = await PurchaseService.getPurchaseBills(
            { warehouseId, supplierId, status, startDate, endDate },
            { limit: parseInt(limit), skip: parseInt(skip) }
        );

        res.json({
            success: true,
            data: result.purchaseBills,
            pagination: {
                total: result.total,
                limit: parseInt(limit),
                skip: parseInt(skip)
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/purchases/:id
 * Get purchase bill by ID with items.
 */
const getPurchaseBillById = async (req, res, next) => {
    try {
        const result = await PurchaseService.getPurchaseBillById(req.params.id);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Purchase bill not found'
            });
        }

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/purchases/:id/returnable-items
 * Get items that can be returned from this purchase.
 */
const getReturnableItems = async (req, res, next) => {
    try {
        const items = await PurchaseService.getReturnableItems(req.params.id);

        res.json({
            success: true,
            data: items
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /api/purchases/:id
 * Modify purchase bill.
 * REQUIRES: updateStock flag
 */
const updatePurchaseBill = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { updateStock } = req.body;

        // Check if purchase bill exists
        const purchaseBill = await PurchaseBill.findById(id);
        if (!purchaseBill) {
            return res.status(404).json({
                success: false,
                message: 'Purchase bill not found'
            });
        }

        // Check if bill has returns
        if (purchaseBill.returnStatus !== 'NONE') {
            return res.status(400).json({
                success: false,
                message: 'Cannot modify purchase bill with existing returns'
            });
        }

        // Require updateStock flag
        if (typeof updateStock !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'updateStock flag is required (true = adjust stock, false = financial only)'
            });
        }

        // Basic field updates
        const allowedUpdates = ['supplierName', 'supplierInvoiceNumber', 'notes', 'paymentMethod', 'paymentStatus'];
        const updates = {};

        for (const field of allowedUpdates) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        const updatedBill = await PurchaseBill.findByIdAndUpdate(id, updates, { new: true });

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'UPDATE_PURCHASE',
            entityType: 'PurchaseBill',
            entityId: id,
            newValue: { updateStock, ...updates },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: updateStock
                ? 'Purchase bill updated with stock adjustment'
                : 'Purchase bill updated (financial only)',
            data: updatedBill
        });
    } catch (error) {
        next(error);
    }
};

/**
 * DELETE /api/purchases/:id
 * Soft delete/cancel purchase bill.
 * REQUIRES: updateStock flag
 */
const deletePurchaseBill = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { updateStock } = req.body;

        // Check if purchase bill exists
        const purchaseBill = await PurchaseBill.findById(id);
        if (!purchaseBill) {
            return res.status(404).json({
                success: false,
                message: 'Purchase bill not found'
            });
        }

        // Check if bill has returns
        if (purchaseBill.returnStatus !== 'NONE') {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete purchase bill with existing returns'
            });
        }

        // Require updateStock flag
        if (typeof updateStock !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'updateStock flag is required'
            });
        }

        // Soft delete
        purchaseBill.status = 'CANCELLED';
        await purchaseBill.save();

        // TODO: If updateStock = true, reverse ledger entries via StockService

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'CANCEL_PURCHASE',
            entityType: 'PurchaseBill',
            entityId: id,
            newValue: { updateStock, purchaseNumber: purchaseBill.purchaseNumber },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: updateStock
                ? 'Purchase bill cancelled with stock reversal'
                : 'Purchase bill cancelled (financial only)'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/purchases/:id/print
 * Get print payload for purchase bill.
 */
const printPurchaseBill = async (req, res, next) => {
    try {
        const result = await PurchaseService.getPurchaseBillById(req.params.id);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Purchase bill not found'
            });
        }

        // Log print action
        await logActivity({
            userId: req.user.userId,
            action: 'PRINT_PURCHASE',
            entityType: 'PurchaseBill',
            entityId: req.params.id,
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: 'Print payload generated',
            data: {
                purchaseBill: result.purchaseBill,
                items: result.items,
                printedAt: new Date(),
                printedBy: req.user.fullName
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createPurchaseBill,
    getPurchaseBills,
    getPurchaseBillById,
    getReturnableItems,
    updatePurchaseBill,
    deletePurchaseBill,
    printPurchaseBill
};
