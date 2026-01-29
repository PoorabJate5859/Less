/**
 * Purchase Return Controller
 * Purchase return operations.
 * 
 * CRITICAL RULES:
 * - Returns NEVER modify original purchase bills
 * - Returns ALWAYS create NEW records
 * - Return qty <= purchased qty - already returned qty
 * - Use PurchaseReturnService only
 */

const { PurchaseReturnService, PurchaseService } = require('../services');
const { logActivity } = require('../middleware');

/**
 * POST /api/purchase-returns
 * Create new purchase return.
 */
const createPurchaseReturn = async (req, res, next) => {
    try {
        const {
            originalPurchaseId,
            supplierId,
            warehouseId,
            items,
            updateStock,
            remarks
        } = req.body;

        // Validate items have barcodeId
        for (const item of items) {
            if (!item.barcodeId) {
                return res.status(400).json({
                    success: false,
                    message: 'Each return item must have a barcodeId'
                });
            }
            if (!item.returnQty || item.returnQty < 1) {
                return res.status(400).json({
                    success: false,
                    message: 'Each return item must have returnQty >= 1'
                });
            }
        }

        // Require updateStock flag
        if (typeof updateStock !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'updateStock flag is required (true = adjust stock, false = financial only)'
            });
        }

        const result = await PurchaseReturnService.createPurchaseReturn({
            originalPurchaseId,
            supplierId,
            warehouseId,
            items,
            updateStock,
            remarks,
            userId: req.user.userId
        });

        res.status(201).json({
            success: true,
            message: updateStock
                ? 'Purchase return created with stock adjustment'
                : 'Purchase return created (financial only)',
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/purchase-returns
 * List purchase returns with filters.
 */
const getPurchaseReturns = async (req, res, next) => {
    try {
        const {
            warehouseId,
            supplierId,
            startDate,
            endDate,
            limit = 20,
            skip = 0
        } = req.query;

        const result = await PurchaseReturnService.getPurchaseReturns(
            { warehouseId, supplierId, startDate, endDate },
            { limit: parseInt(limit), skip: parseInt(skip) }
        );

        res.json({
            success: true,
            data: result.purchaseReturns,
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
 * GET /api/purchase-returns/:id
 * Get purchase return by ID with items.
 */
const getPurchaseReturnById = async (req, res, next) => {
    try {
        const result = await PurchaseReturnService.getPurchaseReturnById(req.params.id);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Purchase return not found'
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
 * GET /api/purchase-returns/by-purchase/:purchaseId
 * Get all returns for a specific purchase bill.
 */
const getReturnsByPurchase = async (req, res, next) => {
    try {
        const { purchaseId } = req.params;

        const PurchaseReturn = require('../models/purchaseReturn.model');
        const returns = await PurchaseReturn.find({
            originalPurchaseId: purchaseId,
            status: 'COMPLETED'
        })
            .sort({ createdAt: -1 })
            .populate('createdBy', 'fullName');

        // Also get returnable items
        const returnableItems = await PurchaseService.getReturnableItems(purchaseId);

        res.json({
            success: true,
            data: {
                returns,
                returnableItems
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/purchase-returns/:id/print
 * Get print payload for purchase return.
 */
const printPurchaseReturn = async (req, res, next) => {
    try {
        const result = await PurchaseReturnService.getPurchaseReturnById(req.params.id);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Purchase return not found'
            });
        }

        // Log print action
        await logActivity({
            userId: req.user.userId,
            action: 'PRINT_PURCHASE_RETURN',
            entityType: 'PurchaseReturn',
            entityId: req.params.id,
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: 'Print payload generated',
            data: {
                purchaseReturn: result.purchaseReturn,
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
    createPurchaseReturn,
    getPurchaseReturns,
    getPurchaseReturnById,
    getReturnsByPurchase,
    printPurchaseReturn
};
