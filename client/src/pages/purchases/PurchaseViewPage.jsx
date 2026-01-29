/**
 * PurchaseViewPage
 * View purchase bill details with print option.
 */

import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getPurchaseById, printPurchase, cancelPurchase } from '@/api/purchase.api';
import { useAuth } from '@/context/AuthContext';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import toast from 'react-hot-toast';
import {
    ArrowLeft,
    Printer,
    FileText,
    Truck,
    Calendar,
    CreditCard,
    Warehouse,
    Package,
    XCircle,
    AlertCircle,
    Receipt
} from 'lucide-react';
import { useState } from 'react';

const PurchaseViewPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isAdmin } = useAuth();
    const queryClient = useQueryClient();
    const [showCancelConfirm, setShowCancelConfirm] = useState(false);

    // Fetch purchase
    const { data, isLoading, error } = useQuery({
        queryKey: ['purchase', id],
        queryFn: () => getPurchaseById(id),
        enabled: !!id
    });

    const purchase = data?.data?.purchaseBill;
    const items = data?.data?.items || [];

    // Print mutation
    const printMutation = useMutation({
        mutationFn: () => printPurchase(id),
        onSuccess: (response) => {
            handlePrint(response.data);
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to print');
        }
    });

    // Cancel mutation
    const cancelMutation = useMutation({
        mutationFn: () => cancelPurchase(id, true),
        onSuccess: () => {
            toast.success('Purchase cancelled successfully');
            queryClient.invalidateQueries(['purchase', id]);
            queryClient.invalidateQueries(['purchases']);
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
            toast.error('Pop-up blocked. Please allow pop-ups.');
            return;
        }

        const bill = printData.purchaseBill;
        const itms = printData.items;

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Purchase ${bill.purchaseNumber}</title>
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
                <h1>PURCHASE BILL</h1>
                <div class="header">
                    <div>
                        <div class="info"><label>Purchase #:</label> ${bill.purchaseNumber}</div>
                        <div class="info"><label>Date:</label> ${new Date(bill.purchaseDate).toLocaleDateString('en-IN')}</div>
                        ${bill.supplierInvoiceNumber ? `<div class="info"><label>Supplier Inv:</label> ${bill.supplierInvoiceNumber}</div>` : ''}
                    </div>
                    <div>
                        <div class="info"><label>Supplier:</label> ${bill.supplierName || bill.supplierId?.supplierName || 'N/A'}</div>
                        <div class="info"><label>Warehouse:</label> ${bill.warehouseId?.warehouseName || 'N/A'}</div>
                    </div>
                </div>
                
                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Item</th>
                            <th>Color</th>
                            <th>Qty</th>
                            <th>Cost</th>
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
                                <td>₹${item.unitCost?.toFixed(2)}</td>
                                <td>₹${item.lineTotal?.toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colspan="5" align="right">Subtotal</td>
                            <td>₹${bill.subtotal?.toFixed(2)}</td>
                        </tr>
                        <tr class="total-row">
                            <td colspan="5" align="right">Grand Total</td>
                            <td>₹${bill.grandTotal?.toFixed(2)}</td>
                        </tr>
                    </tfoot>
                </table>
                
                <div class="info"><label>Payment:</label> ${bill.paymentMethod} - ${bill.paymentStatus}</div>
                ${bill.notes ? `<div class="info"><label>Notes:</label> ${bill.notes}</div>` : ''}
                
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

    // Status badge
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
                    <button onClick={() => navigate('/purchases')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Purchase Details</h1>
                </div>
                <TableSkeleton rows={6} />
            </div>
        );
    }

    if (error || !purchase) {
        return (
            <div>
                <div className="flex items-center gap-4 mb-6">
                    <button onClick={() => navigate('/purchases')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Purchase Details</h1>
                </div>
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-6 text-center">
                    <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
                    <p className="text-red-600 dark:text-red-400">
                        {error?.message || 'Purchase not found'}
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
                        onClick={() => navigate('/purchases')}
                        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                            <FileText className="w-6 h-6" />
                            {purchase.purchaseNumber}
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400 text-sm">
                            {formatDate(purchase.purchaseDate)}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <StatusBadge status={purchase.status} />
                    <button
                        onClick={() => printMutation.mutate()}
                        disabled={printMutation.isPending}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-blue-400 transition-colors"
                    >
                        <Printer className="w-4 h-4" />
                        Print
                    </button>
                    {isAdmin && purchase.status === 'ACTIVE' && (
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
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                {/* Supplier */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                        <Truck className="w-4 h-4" />
                        Supplier
                    </div>
                    <p className="font-medium text-gray-900 dark:text-white">
                        {purchase.supplierId?.supplierName || purchase.supplierName || 'N/A'}
                    </p>
                </div>

                {/* Supplier Invoice */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                        <Receipt className="w-4 h-4" />
                        Supplier Invoice
                    </div>
                    <p className="font-medium text-gray-900 dark:text-white">
                        {purchase.supplierInvoiceNumber || 'N/A'}
                    </p>
                </div>

                {/* Warehouse */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                        <Warehouse className="w-4 h-4" />
                        Warehouse
                    </div>
                    <p className="font-medium text-gray-900 dark:text-white">
                        {purchase.warehouseId?.warehouseName || 'Unknown'}
                    </p>
                </div>

                {/* Payment */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                        <CreditCard className="w-4 h-4" />
                        Payment
                    </div>
                    <p className="font-medium text-gray-900 dark:text-white">
                        {purchase.paymentMethod} • <span className={
                            purchase.paymentStatus === 'PAID' ? 'text-green-600' :
                                purchase.paymentStatus === 'PENDING' ? 'text-red-600' : 'text-yellow-600'
                        }>{purchase.paymentStatus}</span>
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
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Unit Cost</th>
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
                                    <td className="px-6 py-4 text-sm text-right text-gray-600 dark:text-gray-400">{formatCurrency(item.unitCost)}</td>
                                    <td className="px-6 py-4 text-sm text-right font-medium text-gray-900 dark:text-white">{formatCurrency(item.lineTotal || item.unitCost * item.quantity)}</td>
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
                            <span className="text-gray-900 dark:text-white">{formatCurrency(purchase.subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-lg font-semibold pt-2 border-t border-gray-300 dark:border-gray-600">
                            <span className="text-gray-900 dark:text-white">Grand Total</span>
                            <span className="text-gray-900 dark:text-white">{formatCurrency(purchase.grandTotal)}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Notes */}
            {purchase.notes && (
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Notes</h3>
                    <p className="text-gray-900 dark:text-white">{purchase.notes}</p>
                </div>
            )}

            {/* Cancel Confirmation Modal */}
            {showCancelConfirm && (
                <>
                    <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setShowCancelConfirm(false)} />
                    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full shadow-xl">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Cancel Purchase?</h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-6">
                                This will cancel <strong>{purchase.purchaseNumber}</strong> and reverse stock entries. This cannot be undone.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowCancelConfirm(false)}
                                    className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg font-medium"
                                >
                                    Keep Purchase
                                </button>
                                <button
                                    onClick={() => cancelMutation.mutate()}
                                    disabled={cancelMutation.isPending}
                                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 disabled:bg-red-400"
                                >
                                    {cancelMutation.isPending ? 'Cancelling...' : 'Cancel Purchase'}
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default PurchaseViewPage;
