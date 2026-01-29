/**
 * Sales Return Controller
 * Sales return operations.
 * 
 * CRITICAL RULES:
 * - Returns NEVER modify original invoices
 * - Returns ALWAYS create NEW records
 * - Return qty <= sold qty - already returned qty
 * - Use SalesReturnService only
 */

const { SalesReturnService, SalesService } = require('../services');
const { logActivity } = require('../middleware');

/**
 * POST /api/sales-returns
 * Create new sales return.
 */
const createSalesReturn = async (req, res, next) => {
    try {
        const {
            originalInvoiceId,
            customerId,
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

        const result = await SalesReturnService.createSalesReturn({
            originalInvoiceId,
            customerId,
            warehouseId,
            items,
            updateStock,
            remarks,
            userId: req.user.userId
        });

        res.status(201).json({
            success: true,
            message: updateStock
                ? 'Sales return created with stock adjustment'
                : 'Sales return created (financial only)',
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/sales-returns
 * List sales returns with filters.
 */
const getSalesReturns = async (req, res, next) => {
    try {
        const {
            warehouseId,
            customerId,
            startDate,
            endDate,
            limit = 20,
            skip = 0
        } = req.query;

        const result = await SalesReturnService.getSalesReturns(
            { warehouseId, customerId, startDate, endDate },
            { limit: parseInt(limit), skip: parseInt(skip) }
        );

        res.json({
            success: true,
            data: result.salesReturns,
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
 * GET /api/sales-returns/:id
 * Get sales return by ID with items.
 */
const getSalesReturnById = async (req, res, next) => {
    try {
        const result = await SalesReturnService.getSalesReturnById(req.params.id);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Sales return not found'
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
 * GET /api/sales-returns/by-invoice/:invoiceId
 * Get all returns for a specific invoice.
 */
const getReturnsByInvoice = async (req, res, next) => {
    try {
        const { invoiceId } = req.params;

        const SalesReturn = require('../models/salesReturn.model');
        const returns = await SalesReturn.find({
            originalInvoiceId: invoiceId,
            status: 'COMPLETED'
        })
            .sort({ createdAt: -1 })
            .populate('createdBy', 'fullName');

        // Also get returnable items
        const returnableItems = await SalesService.getReturnableItems(invoiceId);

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
 * POST /api/sales-returns/:id/print
 * Get print payload for sales return.
 */
const printSalesReturn = async (req, res, next) => {
    try {
        const result = await SalesReturnService.getSalesReturnById(req.params.id);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Sales return not found'
            });
        }

        // Log print action
        await logActivity({
            userId: req.user.userId,
            action: 'PRINT_SALES_RETURN',
            entityType: 'SalesReturn',
            entityId: req.params.id,
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: 'Print payload generated',
            data: {
                salesReturn: result.salesReturn,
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
    createSalesReturn,
    getSalesReturns,
    getSalesReturnById,
    getReturnsByInvoice,
    printSalesReturn
};
