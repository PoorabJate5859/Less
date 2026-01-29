/**
 * Expense Controller
 * Expense bill operations.
 * 
 * CRITICAL RULES:
 * - Expense NEVER affects stock
 * - Expense NEVER touches StockLedger
 * - Expense NEVER uses barcodeId
 * - Pure financial tracking only
 */

const Expense = require('../models/expense.model');
const { logActivity } = require('../middleware');
const { InvoiceNumberService } = require('../services');

/**
 * POST /api/expenses
 * Create new expense.
 */
const createExpense = async (req, res, next) => {
    try {
        const {
            expenseCategory,
            description,
            amount,
            expenseDate,
            paymentMethod,
            vendorName,
            receiptNumber,
            notes,
            warehouseId
        } = req.body;

        // Generate expense number
        const expenseNumber = await InvoiceNumberService.generateExpenseNumber(Expense);

        const expense = new Expense({
            expenseNumber,
            expenseCategory,
            description,
            amount,
            expenseDate: expenseDate || new Date(),
            paymentMethod: paymentMethod || 'CASH',
            vendorName,
            receiptNumber,
            notes,
            warehouseId,
            status: 'ACTIVE',
            createdBy: req.user.userId
        });

        await expense.save();

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'CREATE_EXPENSE',
            entityType: 'Expense',
            entityId: expense._id,
            newValue: { expenseNumber, amount, expenseCategory },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.status(201).json({
            success: true,
            message: 'Expense created successfully',
            data: expense
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/expenses
 * List expenses with filters.
 */
const getExpenses = async (req, res, next) => {
    try {
        const {
            warehouseId,
            expenseCategory,
            startDate,
            endDate,
            status,
            limit = 20,
            skip = 0
        } = req.query;

        const query = {};

        if (warehouseId) query.warehouseId = warehouseId;
        if (expenseCategory) query.expenseCategory = expenseCategory;
        if (status) query.status = status;

        if (startDate || endDate) {
            query.expenseDate = {};
            if (startDate) query.expenseDate.$gte = new Date(startDate);
            if (endDate) query.expenseDate.$lte = new Date(endDate);
        }

        const expenses = await Expense.find(query)
            .sort({ expenseDate: -1 })
            .skip(parseInt(skip))
            .limit(parseInt(limit))
            .populate('warehouseId', 'warehouseName')
            .populate('createdBy', 'fullName');

        const total = await Expense.countDocuments(query);

        res.json({
            success: true,
            data: expenses,
            pagination: {
                total,
                limit: parseInt(limit),
                skip: parseInt(skip)
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/expenses/:id
 * Get expense by ID.
 */
const getExpenseById = async (req, res, next) => {
    try {
        const expense = await Expense.findById(req.params.id)
            .populate('warehouseId', 'warehouseName')
            .populate('createdBy', 'fullName');

        if (!expense) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        res.json({
            success: true,
            data: expense
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /api/expenses/:id
 * Update expense.
 */
const updateExpense = async (req, res, next) => {
    try {
        const { id } = req.params;
        const {
            expenseCategory,
            description,
            amount,
            expenseDate,
            paymentMethod,
            vendorName,
            receiptNumber,
            notes
        } = req.body;

        const expense = await Expense.findById(id);

        if (!expense) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        if (expense.status === 'CANCELLED') {
            return res.status(400).json({
                success: false,
                message: 'Cannot modify cancelled expense'
            });
        }

        const previousValue = {
            amount: expense.amount,
            expenseCategory: expense.expenseCategory
        };

        // Update fields
        if (expenseCategory) expense.expenseCategory = expenseCategory;
        if (description !== undefined) expense.description = description;
        if (amount !== undefined) expense.amount = amount;
        if (expenseDate) expense.expenseDate = expenseDate;
        if (paymentMethod) expense.paymentMethod = paymentMethod;
        if (vendorName !== undefined) expense.vendorName = vendorName;
        if (receiptNumber !== undefined) expense.receiptNumber = receiptNumber;
        if (notes !== undefined) expense.notes = notes;

        await expense.save();

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'UPDATE_EXPENSE',
            entityType: 'Expense',
            entityId: id,
            previousValue,
            newValue: { amount: expense.amount, expenseCategory: expense.expenseCategory },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: 'Expense updated successfully',
            data: expense
        });
    } catch (error) {
        next(error);
    }
};

/**
 * DELETE /api/expenses/:id
 * Soft delete expense.
 */
const deleteExpense = async (req, res, next) => {
    try {
        const expense = await Expense.findById(req.params.id);

        if (!expense) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        expense.status = 'CANCELLED';
        await expense.save();

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'CANCEL_EXPENSE',
            entityType: 'Expense',
            entityId: req.params.id,
            newValue: { expenseNumber: expense.expenseNumber },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: 'Expense cancelled successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/expenses/:id/print
 * Get print payload for expense.
 */
const printExpense = async (req, res, next) => {
    try {
        const expense = await Expense.findById(req.params.id)
            .populate('warehouseId', 'warehouseName')
            .populate('createdBy', 'fullName');

        if (!expense) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        // Log print action
        await logActivity({
            userId: req.user.userId,
            action: 'PRINT_EXPENSE',
            entityType: 'Expense',
            entityId: req.params.id,
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: 'Print payload generated',
            data: {
                expense,
                printedAt: new Date(),
                printedBy: req.user.fullName
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/expenses/summary
 * Get expense summary by category.
 */
const getExpenseSummary = async (req, res, next) => {
    try {
        const { warehouseId, startDate, endDate } = req.query;

        const matchStage = { status: 'ACTIVE' };
        if (warehouseId) matchStage.warehouseId = new require('mongoose').Types.ObjectId(warehouseId);
        if (startDate || endDate) {
            matchStage.expenseDate = {};
            if (startDate) matchStage.expenseDate.$gte = new Date(startDate);
            if (endDate) matchStage.expenseDate.$lte = new Date(endDate);
        }

        const summary = await Expense.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: '$expenseCategory',
                    totalAmount: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { totalAmount: -1 } }
        ]);

        const grandTotal = summary.reduce((sum, cat) => sum + cat.totalAmount, 0);

        res.json({
            success: true,
            data: {
                byCategory: summary,
                grandTotal
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createExpense,
    getExpenses,
    getExpenseById,
    updateExpense,
    deleteExpense,
    printExpense,
    getExpenseSummary
};
