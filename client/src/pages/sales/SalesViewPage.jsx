/**
 * SalesViewPage
 * View sales invoice details with print option.
 */

import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSaleById, printSale, cancelSale } from '@/api/sales.api';
import { useAuth } from '@/context/AuthContext';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import toast from 'react-hot-toast';
import {
    ArrowLeft,
    Printer,
    FileText,
    User,
    Calendar,
    CreditCard,
    Warehouse,
    Package,
    XCircle,
    AlertCircle
} from 'lucide-react';
import { useState } from 'react';

const SalesViewPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isAdmin } = useAuth();
    const queryClient = useQueryClient();
    const [showCancelConfirm, setShowCancelConfirm] = useState(false);

    // Fetch invoice
    const { data, isLoading, error } = useQuery({
        queryKey: ['sale', id],
        queryFn: () => getSaleById(id),
        enabled: !!id
    });

    const invoice = data?.data?.invoice;
    const items = data?.data?.items || [];

    // Print mutation
    const printMutation = useMutation({
        mutationFn: () => printSale(id),
        onSuccess: (response) => {
            // Open print dialog with invoice data
            const printData = response.data;
            handlePrint(printData);
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to print');
        }
    });

    // Cancel mutation
    const cancelMutation = useMutation({
        mutationFn: () => cancelSale(id, true),
        onSuccess: () => {
            toast.success('Invoice cancelled successfully');
            queryClient.invalidateQueries(['sale', id]);
            queryClient.invalidateQueries(['sales']);
            setShowCancelConfirm(false);
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to cancel');
        }
    });

    // Handle print
    const handlePrint = (printData) => {
        const printWindow = window.open('', '_blank', 'width=800,height=600');
        if (!printWindow) {
            toast.error('Pop-up blocked. Please allow pop-ups for printing.');
            return;
        }

        const inv = printData.invoice;
        const itms = printData.items;

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Invoice ${inv.invoiceNumber}</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: 0 auto; }
                    h1 { text-align: center; margin-bottom: 20px; }
                    .header { display: flex; justify-content: space-between; margin-bottom: 20px; }
                    .info { margin-bottom: 10px; }
                    .info label { font-weight: bold; }
                    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                    th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                    th { background-color: #f5f5f5; }
                    .total-row { font-weight: bold; background-color: #f5f5f5; }
                    .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
                    @media print { button { display: none; } }
                </style>
            </head>
            <body>
                <h1>INVOICE</h1>
                <div class="header">
                    <div>
                        <div class="info"><label>Invoice #:</label> ${inv.invoiceNumber}</div>
                        <div class="info"><label>Date:</label> ${new Date(inv.invoiceDate).toLocaleDateString('en-IN')}</div>
                    </div>
                    <div>
                        <div class="info"><label>Customer:</label> ${inv.customerName || inv.customerId?.customerName || 'Walk-in'}</div>
                        ${inv.customerPhone ? `<div class="info"><label>Phone:</label> ${inv.customerPhone}</div>` : ''}
                    </div>
                </div>
                
                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Item</th>
                            <th>Color</th>
                            <th>Qty</th>
                            <th>Price</th>
                            <th>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itms.map((item, i) => `
                            <tr>
                                <td>${i + 1}</td>
                                <td>${item.itemName || '-'}</td>
                                <td>${item.colorName || '-'}</td>
                                <td>${item.quantity}</td>
                                <td>₹${item.unitPrice?.toFixed(2)}</td>
                                <td>₹${item.lineTotal?.toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colspan="5" align="right">Subtotal</td>
                            <td>₹${inv.subtotal?.toFixed(2)}</td>
                        </tr>
                        ${inv.discountAmount > 0 ? `
                            <tr>
                                <td colspan="5" align="right">Discount</td>
                                <td>-₹${inv.discountAmount?.toFixed(2)}</td>
                            </tr>
                        ` : ''}
                        ${inv.taxAmount > 0 ? `
                            <tr>
                                <td colspan="5" align="right">Tax</td>
                                <td>₹${inv.taxAmount?.toFixed(2)}</td>
                            </tr>
                        ` : ''}
                        <tr class="total-row">
                            <td colspan="5" align="right">Grand Total</td>
                            <td>₹${inv.grandTotal?.toFixed(2)}</td>
                        </tr>
                    </tfoot>
                </table>
                
                <div class="info"><label>Payment:</label> ${inv.paymentMethod} - ${inv.paymentStatus}</div>
                ${inv.notes ? `<div class="info"><label>Notes:</label> ${inv.notes}</div>` : ''}
                
                <div class="footer">
                    <p>Printed on ${new Date().toLocaleString('en-IN')}</p>
                    <p>Thank you for your business!</p>
                </div>
                
                <script>window.onload = function() { window.print(); }</script>
            </body>
            </html>
        `;

        printWindow.document.write(html);
        printWindow.document.close();
    };

    // Format helpers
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

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 2
        }).format(amount || 0);
    };

    // Status badges
    const StatusBadge = ({ status }) => {
        const styles = {
            ACTIVE: 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400',
            CANCELLED: 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400',
            RETURNED: 'bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-400',
            PARTIALLY_RETURNED: 'bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400'
        };
        return (
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${styles[status] || 'bg-gray-100'}`}>
                {status?.replace('_', ' ') || 'Unknown'}
            </span>
        );
    };

    if (isLoading) {
        return (
            <div>
                <div className="flex items-center gap-4 mb-6">
                    <button onClick={() => navigate('/sales')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Invoice Details</h1>
                </div>
                <TableSkeleton rows={6} />
            </div>
        );
    }

    if (error || !invoice) {
        return (
            <div>
                <div className="flex items-center gap-4 mb-6">
                    <button onClick={() => navigate('/sales')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Invoice Details</h1>
                </div>
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-6 text-center">
                    <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
                    <p className="text-red-600 dark:text-red-400">
                        {error?.message || 'Invoice not found'}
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
                        onClick={() => navigate('/sales')}
                        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                            <FileText className="w-6 h-6" />
                            {invoice.invoiceNumber}
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400 text-sm">
                            {formatDate(invoice.invoiceDate)}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <StatusBadge status={invoice.status} />
                    <button
                        onClick={() => printMutation.mutate()}
                        disabled={printMutation.isPending}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-blue-400 transition-colors"
                    >
                        <Printer className="w-4 h-4" />
                        Print
                    </button>
                    {isAdmin && invoice.status === 'ACTIVE' && (
                        <button
                            onClick={() => setShowCancelConfirm(true)}
                            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
                        >
                            <XCircle className="w-4 h-4" />
                            Cancel
                        </button>
                    )}
                </div>
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                {/* Customer */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                        <User className="w-4 h-4" />
                        Customer
                    </div>
                    <p className="font-medium text-gray-900 dark:text-white">
                        {invoice.customerId?.customerName || invoice.customerName || 'Walk-in Customer'}
                    </p>
                    {invoice.customerPhone && (
                        <p className="text-sm text-gray-500 dark:text-gray-400">{invoice.customerPhone}</p>
                    )}
                </div>

                {/* Warehouse */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                        <Warehouse className="w-4 h-4" />
                        Warehouse
                    </div>
                    <p className="font-medium text-gray-900 dark:text-white">
                        {invoice.warehouseId?.warehouseName || 'Unknown'}
                    </p>
                </div>

                {/* Payment */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                        <CreditCard className="w-4 h-4" />
                        Payment
                    </div>
                    <p className="font-medium text-gray-900 dark:text-white">
                        {invoice.paymentMethod} • <span className={
                            invoice.paymentStatus === 'PAID' ? 'text-green-600' :
                                invoice.paymentStatus === 'PENDING' ? 'text-red-600' : 'text-yellow-600'
                        }>{invoice.paymentStatus}</span>
                    </p>
                </div>
            </div>

            {/* Items Table */}
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 overflow-hidden mb-6">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                        <Package className="w-5 h-5" />
                        Items ({items.length})
                    </h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 dark:bg-gray-700/50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">#</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Product</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Color</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Qty</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Unit Price</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Total</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {items.map((item, index) => (
                                <tr key={item._id || index}>
                                    <td className="px-6 py-4 text-sm text-gray-500">{index + 1}</td>
                                    <td className="px-6 py-4">
                                        <div className="font-medium text-gray-900 dark:text-white">{item.itemName || '-'}</div>
                                        <div className="text-xs text-gray-500">{item.itemCode || ''}</div>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">{item.colorName || '-'}</td>
                                    <td className="px-6 py-4 text-sm text-right text-gray-900 dark:text-white">{item.quantity}</td>
                                    <td className="px-6 py-4 text-sm text-right text-gray-600 dark:text-gray-400">{formatCurrency(item.unitPrice)}</td>
                                    <td className="px-6 py-4 text-sm text-right font-medium text-gray-900 dark:text-white">{formatCurrency(item.lineTotal || item.unitPrice * item.quantity)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Totals */}
                <div className="px-6 py-4 bg-gray-50 dark:bg-gray-700/50 border-t border-gray-200 dark:border-gray-700">
                    <div className="max-w-xs ml-auto space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-600 dark:text-gray-400">Subtotal</span>
                            <span className="text-gray-900 dark:text-white">{formatCurrency(invoice.subtotal)}</span>
                        </div>
                        {invoice.discountAmount > 0 && (
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-600 dark:text-gray-400">Discount</span>
                                <span className="text-red-600">-{formatCurrency(invoice.discountAmount)}</span>
                            </div>
                        )}
                        {invoice.taxAmount > 0 && (
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-600 dark:text-gray-400">Tax</span>
                                <span className="text-gray-900 dark:text-white">{formatCurrency(invoice.taxAmount)}</span>
                            </div>
                        )}
                        <div className="flex justify-between text-lg font-semibold pt-2 border-t border-gray-300 dark:border-gray-600">
                            <span className="text-gray-900 dark:text-white">Grand Total</span>
                            <span className="text-gray-900 dark:text-white">{formatCurrency(invoice.grandTotal)}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Notes */}
            {invoice.notes && (
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Notes</h3>
                    <p className="text-gray-900 dark:text-white">{invoice.notes}</p>
                </div>
            )}

            {/* Cancel Confirmation Modal */}
            {showCancelConfirm && (
                <>
                    <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setShowCancelConfirm(false)} />
                    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full shadow-xl">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Cancel Invoice?</h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-6">
                                This will cancel invoice <strong>{invoice.invoiceNumber}</strong> and restore stock. This action cannot be undone.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowCancelConfirm(false)}
                                    className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg font-medium"
                                >
                                    Keep Invoice
                                </button>
                                <button
                                    onClick={() => cancelMutation.mutate()}
                                    disabled={cancelMutation.isPending}
                                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 disabled:bg-red-400"
                                >
                                    {cancelMutation.isPending ? 'Cancelling...' : 'Cancel Invoice'}
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default SalesViewPage;
