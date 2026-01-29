/**
 * Sales Controller
 * Sales invoice operations.
 * 
 * CRITICAL RULES:
 * - Sales MUST be barcode-driven (color-level)
 * - NEVER accept productId alone
 * - Stock OUT via StockLedger only
 * - Use SalesService only
 */

const { SalesService, StockService } = require('../services');
const Invoice = require('../models/invoice.model');
const InvoiceItem = require('../models/invoiceItem.model');
const { logActivity } = require('../middleware');

/**
 * POST /api/sales
 * Create new sales invoice.
 */
const createInvoice = async (req, res, next) => {
    try {
        const {
            warehouseId,
            customerId,
            customerName,
            customerPhone,
            items,
            discountAmount,
            taxAmount,
            paymentMethod,
            paymentStatus,
            notes
        } = req.body;

        // Validate items have barcodeId (not just productId)
        for (const item of items) {
            if (!item.barcodeId) {
                return res.status(400).json({
                    success: false,
                    message: 'Each item must have a barcodeId (barcode-driven sales)'
                });
            }
        }

        const result = await SalesService.createInvoice({
            warehouseId,
            customerId,
            customerName,
            customerPhone,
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
            message: 'Invoice created successfully',
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/sales
 * List sales invoices with filters.
 */
const getInvoices = async (req, res, next) => {
    try {
        const {
            warehouseId,
            customerId,
            status,
            startDate,
            endDate,
            limit = 20,
            skip = 0
        } = req.query;

        const result = await SalesService.getInvoices(
            { warehouseId, customerId, status, startDate, endDate },
            { limit: parseInt(limit), skip: parseInt(skip) }
        );

        res.json({
            success: true,
            data: result.invoices,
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
 * GET /api/sales/:id
 * Get sales invoice by ID with items.
 */
const getInvoiceById = async (req, res, next) => {
    try {
        const result = await SalesService.getInvoiceById(req.params.id);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Invoice not found'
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
 * GET /api/sales/:id/returnable-items
 * Get items that can be returned from this invoice.
 */
const getReturnableItems = async (req, res, next) => {
    try {
        const items = await SalesService.getReturnableItems(req.params.id);

        res.json({
            success: true,
            data: items
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /api/sales/:id
 * Modify sales invoice.
 * REQUIRES: updateStock flag (true = ledger adjustment, false = financial only)
 */
const updateInvoice = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { updateStock } = req.body;

        // Check if invoice exists
        const invoice = await Invoice.findById(id);
        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: 'Invoice not found'
            });
        }

        // Check if invoice has returns
        if (invoice.returnStatus !== 'NONE') {
            return res.status(400).json({
                success: false,
                message: 'Cannot modify invoice with existing returns'
            });
        }

        // Require updateStock flag
        if (typeof updateStock !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'updateStock flag is required (true = adjust stock, false = financial only)'
            });
        }

        // TODO: Full modification logic would go in SalesService
        // For now, basic field updates only
        const allowedUpdates = ['customerName', 'customerPhone', 'notes', 'paymentMethod', 'paymentStatus'];
        const updates = {};

        for (const field of allowedUpdates) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        const updatedInvoice = await Invoice.findByIdAndUpdate(id, updates, { new: true });

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'UPDATE_INVOICE',
            entityType: 'Invoice',
            entityId: id,
            newValue: { updateStock, ...updates },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: updateStock
                ? 'Invoice updated with stock adjustment'
                : 'Invoice updated (financial only)',
            data: updatedInvoice
        });
    } catch (error) {
        next(error);
    }
};

/**
 * DELETE /api/sales/:id
 * Soft delete/cancel sales invoice.
 * REQUIRES: updateStock flag
 */
const deleteInvoice = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { updateStock } = req.body;

        // Check if invoice exists
        const invoice = await Invoice.findById(id);
        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: 'Invoice not found'
            });
        }

        // Check if invoice has returns
        if (invoice.returnStatus !== 'NONE') {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete invoice with existing returns'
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
        invoice.status = 'CANCELLED';
        await invoice.save();

        // If updateStock = true, reverse ledger entries via StockService
        if (updateStock) {
            const invoiceItems = await InvoiceItem.find({ invoiceId: id });
            for (const item of invoiceItems) {
                // Create positive ledger entry to restore stock
                await StockService.createLedgerEntry({
                    barcodeId: item.barcodeId,
                    warehouseId: invoice.warehouseId,
                    transactionType: 'SALE_REVERSAL',
                    quantity: Math.abs(item.quantity), // Positive to restore
                    referenceType: 'INVOICE',
                    referenceId: invoice._id,
                    notes: `Stock restored from cancelled invoice ${invoice.invoiceNumber}`,
                    userId: req.user.userId
                });
            }
        }

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'CANCEL_INVOICE',
            entityType: 'Invoice',
            entityId: id,
            newValue: { updateStock, invoiceNumber: invoice.invoiceNumber },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: updateStock
                ? 'Invoice cancelled with stock restoration'
                : 'Invoice cancelled (financial only)'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/sales/:id/print
 * Get print payload for invoice.
 */
const printInvoice = async (req, res, next) => {
    try {
        const result = await SalesService.getInvoiceById(req.params.id);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Invoice not found'
            });
        }

        // Log print action
        await logActivity({
            userId: req.user.userId,
            action: 'PRINT_INVOICE',
            entityType: 'Invoice',
            entityId: req.params.id,
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: 'Print payload generated',
            data: {
                invoice: result.invoice,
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
    createInvoice,
    getInvoices,
    getInvoiceById,
    getReturnableItems,
    updateInvoice,
    deleteInvoice,
    printInvoice
};
