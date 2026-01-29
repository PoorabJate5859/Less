/**
 * ExpenseViewPage
 * View expense details with print option.
 */

import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { getExpenseById, printExpense } from '@/api/expense.api';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import toast from 'react-hot-toast';
import {
    ArrowLeft,
    Printer,
    Receipt,
    Calendar,
    DollarSign,
    CreditCard,
    User,
    Building,
    FileText,
    AlertCircle
} from 'lucide-react';

const ExpenseViewPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    // Fetch expense
    const { data, isLoading, error } = useQuery({
        queryKey: ['expense', id],
        queryFn: () => getExpenseById(id),
        enabled: !!id
    });

    const expense = data?.data;

    // Print mutation
    const printMutation = useMutation({
        mutationFn: () => printExpense(id),
        onSuccess: (response) => {
            handlePrint(response.data);
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to print');
        }
    });

    // Handle print
    const handlePrint = (printData) => {
        const printWindow = window.open('', '_blank', 'width=800,height=600');
        if (!printWindow) {
            toast.error('Pop-up blocked. Please allow pop-ups.');
            return;
        }

        const exp = printData.expense;

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Expense Receipt</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 30px; max-width: 600px; margin: 0 auto; }
                    h1 { text-align: center; margin-bottom: 30px; color: #7c3aed; }
                    .receipt-box { border: 2px solid #7c3aed; border-radius: 10px; padding: 20px; }
                    .row { display: flex; justify-content: space-between; margin-bottom: 15px; padding-bottom: 15px; border-bottom: 1px dashed #ddd; }
                    .row:last-child { border-bottom: none; margin-bottom: 0; padding-bottom: 0; }
                    .label { font-weight: bold; color: #666; }
                    .value { text-align: right; color: #333; }
                    .amount-row { background-color: #f3e8ff; margin: -20px; margin-top: 10px; padding: 20px; border-radius: 0 0 8px 8px; }
                    .amount-row .label { color: #7c3aed; font-size: 1.1em; }
                    .amount-row .value { color: #7c3aed; font-size: 1.5em; font-weight: bold; }
                    .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
                    @media print { button { display: none; } }
                </style>
            </head>
            <body>
                <h1>EXPENSE RECEIPT</h1>
                <div class="receipt-box">
                    <div class="row">
                        <span class="label">Date:</span>
                        <span class="value">${new Date(exp.expenseDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                    </div>
                    <div class="row">
                        <span class="label">Category:</span>
                        <span class="value">${exp.expenseCategory}</span>
                    </div>
                    <div class="row">
                        <span class="label">Description:</span>
                        <span class="value">${exp.description}</span>
                    </div>
                    ${exp.vendorName ? `
                    <div class="row">
                        <span class="label">Vendor:</span>
                        <span class="value">${exp.vendorName}</span>
                    </div>
                    ` : ''}
                    <div class="row">
                        <span class="label">Payment Method:</span>
                        <span class="value">${exp.paymentMethod || 'N/A'}</span>
                    </div>
                    ${exp.receiptNumber ? `
                    <div class="row">
                        <span class="label">Receipt #:</span>
                        <span class="value">${exp.receiptNumber}</span>
                    </div>
                    ` : ''}
                    <div class="row amount-row">
                        <span class="label">Amount:</span>
                        <span class="value">₹${exp.amount?.toFixed(2)}</span>
                    </div>
                </div>
                ${exp.notes ? `
                <div style="margin-top: 20px; padding: 15px; background: #f9fafb; border-radius: 8px;">
                    <strong>Notes:</strong> ${exp.notes}
                </div>
                ` : ''}
                <div class="footer">
                    <p>Printed on ${new Date().toLocaleString('en-IN')}</p>
                </div>
                <script>window.onload = function() { window.print(); }</script>
            </body>
            </html>
        `;

        printWindow.document.write(html);
        printWindow.document.close();
    };

    // Format date
    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Format currency
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 2
        }).format(amount || 0);
    };

    // Payment method labels
    const PAYMENT_LABELS = {
        CASH: 'Cash',
        BANK: 'Bank Transfer',
        UPI: 'UPI',
        CARD: 'Card'
    };

    if (isLoading) {
        return (
            <div>
                <div className="flex items-center gap-4 mb-6">
                    <button onClick={() => navigate('/expenses')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Expense Details</h1>
                </div>
                <TableSkeleton rows={8} />
            </div>
        );
    }

    if (error || !expense) {
        return (
            <div>
                <div className="flex items-center gap-4 mb-6">
                    <button onClick={() => navigate('/expenses')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Expense Details</h1>
                </div>
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-6 text-center">
                    <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
                    <p className="text-red-600 dark:text-red-400">
                        {error?.message || 'Expense not found'}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('/expenses')}
                        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                            <Receipt className="w-6 h-6 text-purple-600" />
                            Expense Details
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400 text-sm">
                            {formatDate(expense.expenseDate)}
                        </p>
                    </div>
                </div>
                <button
                    onClick={() => printMutation.mutate()}
                    disabled={printMutation.isPending}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 disabled:bg-purple-400 transition-colors"
                >
                    <Printer className="w-4 h-4" />
                    Print
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Info */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Category & Description */}
                    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-6">
                        <div className="flex items-start gap-4">
                            <div className="p-3 bg-purple-100 dark:bg-purple-500/20 rounded-lg">
                                <DollarSign className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                            </div>
                            <div>
                                <span className="inline-block px-3 py-1 bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-400 rounded-full text-sm font-medium mb-2">
                                    {expense.expenseCategory}
                                </span>
                                <p className="text-lg text-gray-900 dark:text-white">
                                    {expense.description}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Details Grid */}
                    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-6">
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Details</h3>
                        <div className="grid grid-cols-2 gap-4">
                            {/* Date */}
                            <div className="flex items-center gap-3">
                                <Calendar className="w-5 h-5 text-gray-400" />
                                <div>
                                    <p className="text-xs text-gray-500">Date</p>
                                    <p className="text-gray-900 dark:text-white">{formatDate(expense.expenseDate)}</p>
                                </div>
                            </div>

                            {/* Payment Method */}
                            <div className="flex items-center gap-3">
                                <CreditCard className="w-5 h-5 text-gray-400" />
                                <div>
                                    <p className="text-xs text-gray-500">Payment Method</p>
                                    <p className="text-gray-900 dark:text-white">
                                        {PAYMENT_LABELS[expense.paymentMethod] || expense.paymentMethod || '-'}
                                    </p>
                                </div>
                            </div>

                            {/* Vendor */}
                            <div className="flex items-center gap-3">
                                <User className="w-5 h-5 text-gray-400" />
                                <div>
                                    <p className="text-xs text-gray-500">Vendor</p>
                                    <p className="text-gray-900 dark:text-white">{expense.vendorName || '-'}</p>
                                </div>
                            </div>

                            {/* Receipt */}
                            <div className="flex items-center gap-3">
                                <Receipt className="w-5 h-5 text-gray-400" />
                                <div>
                                    <p className="text-xs text-gray-500">Receipt #</p>
                                    <p className="text-gray-900 dark:text-white">{expense.receiptNumber || '-'}</p>
                                </div>
                            </div>

                            {/* Warehouse */}
                            <div className="flex items-center gap-3">
                                <Building className="w-5 h-5 text-gray-400" />
                                <div>
                                    <p className="text-xs text-gray-500">Warehouse</p>
                                    <p className="text-gray-900 dark:text-white">
                                        {expense.warehouseId?.warehouseName || 'Not specified'}
                                    </p>
                                </div>
                            </div>

                            {/* Status */}
                            <div className="flex items-center gap-3">
                                <FileText className="w-5 h-5 text-gray-400" />
                                <div>
                                    <p className="text-xs text-gray-500">Status</p>
                                    <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${expense.status === 'ACTIVE'
                                            ? 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400'
                                            : 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400'
                                        }`}>
                                        {expense.status}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Notes */}
                    {expense.notes && (
                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-6">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Notes</h3>
                            <p className="text-gray-600 dark:text-gray-400">{expense.notes}</p>
                        </div>
                    )}
                </div>

                {/* Amount Card */}
                <div>
                    <div className="bg-gradient-to-br from-purple-600 to-purple-700 rounded-xl p-6 text-white">
                        <p className="text-purple-200 text-sm mb-1">Amount</p>
                        <p className="text-3xl font-bold">{formatCurrency(expense.amount)}</p>
                        <div className="mt-4 pt-4 border-t border-purple-500/30">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-purple-200">Created by</span>
                                <span>{expense.createdBy?.name || 'Unknown'}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm mt-2">
                                <span className="text-purple-200">Created</span>
                                <span>{formatDate(expense.createdAt)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ExpenseViewPage;
