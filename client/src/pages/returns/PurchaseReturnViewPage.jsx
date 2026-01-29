/**
 * PurchaseReturnViewPage
 * View purchase return details with print option.
 */

import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { getPurchaseReturnById, printPurchaseReturn } from '@/api/purchaseReturn.api';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import toast from 'react-hot-toast';
import {
    ArrowLeft,
    Printer,
    FileText,
    Truck,
    Calendar,
    Package,
    AlertCircle,
    RotateCcw,
    CheckCircle,
    XCircle
} from 'lucide-react';

const PurchaseReturnViewPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    // Fetch return
    const { data, isLoading, error } = useQuery({
        queryKey: ['purchase-return', id],
        queryFn: () => getPurchaseReturnById(id),
        enabled: !!id
    });

    const returnData = data?.data?.purchaseReturn;
    const items = data?.data?.items || [];

    // Print mutation
    const printMutation = useMutation({
        mutationFn: () => printPurchaseReturn(id),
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

        const ret = printData.purchaseReturn;
        const itms = printData.items;

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Purchase Return ${ret.returnNumber}</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: 0 auto; }
                    h1 { text-align: center; margin-bottom: 20px; color: #16a34a; }
                    .header { display: flex; justify-content: space-between; margin-bottom: 20px; }
                    .info { margin-bottom: 10px; }
                    .info label { font-weight: bold; }
                    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                    th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                    th { background-color: #dcfce7; }
                    .total-row { font-weight: bold; background-color: #dcfce7; }
                    .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
                    @media print { button { display: none; } }
                </style>
            </head>
            <body>
                <h1>PURCHASE RETURN</h1>
                <div class="header">
                    <div>
                        <div class="info"><label>Return #:</label> ${ret.returnNumber}</div>
                        <div class="info"><label>Date:</label> ${new Date(ret.returnDate).toLocaleDateString('en-IN')}</div>
                        <div class="info"><label>Original Purchase:</label> ${ret.originalPurchaseId?.purchaseNumber || '-'}</div>
                    </div>
                    <div>
                        <div class="info"><label>Supplier:</label> ${ret.supplierId?.supplierName || ret.supplierName || 'N/A'}</div>
                        <div class="info"><label>Stock Updated:</label> ${ret.stockUpdated ? 'Yes' : 'No'}</div>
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
                                <td>${item.returnQty}</td>
                                <td>₹${item.returnPrice?.toFixed(2)}</td>
                                <td>₹${item.lineTotal?.toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                    <tfoot>
                        <tr class="total-row">
                            <td colspan="5" align="right">Total Return Amount</td>
                            <td>₹${ret.totalReturnAmount?.toFixed(2)}</td>
                        </tr>
                    </tfoot>
                </table>
                
                ${ret.remarks ? `<div class="info"><label>Remarks:</label> ${ret.remarks}</div>` : ''}
                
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

    if (isLoading) {
        return (
            <div>
                <div className="flex items-center gap-4 mb-6">
                    <button onClick={() => navigate('/returns?tab=purchase')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Purchase Return Details</h1>
                </div>
                <TableSkeleton rows={6} />
            </div>
        );
    }

    if (error || !returnData) {
        return (
            <div>
                <div className="flex items-center gap-4 mb-6">
                    <button onClick={() => navigate('/returns?tab=purchase')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Purchase Return Details</h1>
                </div>
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-6 text-center">
                    <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
                    <p className="text-red-600 dark:text-red-400">
                        {error?.message || 'Return not found'}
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
                        onClick={() => navigate('/returns?tab=purchase')}
                        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                            <RotateCcw className="w-6 h-6 text-green-600" />
                            {returnData.returnNumber}
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400 text-sm">
                            {formatDate(returnData.returnDate)}
                        </p>
                    </div>
                </div>
                <button
                    onClick={() => printMutation.mutate()}
                    disabled={printMutation.isPending}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:bg-green-400 transition-colors"
                >
                    <Printer className="w-4 h-4" />
                    Print
                </button>
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                {/* Original Purchase */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                        <FileText className="w-4 h-4" />
                        Original Purchase
                    </div>
                    <p className="font-medium text-green-600 dark:text-green-400">
                        {returnData.originalPurchaseId?.purchaseNumber || 'N/A'}
                    </p>
                </div>

                {/* Supplier */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                        <Truck className="w-4 h-4" />
                        Supplier
                    </div>
                    <p className="font-medium text-gray-900 dark:text-white">
                        {returnData.supplierId?.supplierName || returnData.supplierName || 'N/A'}
                    </p>
                </div>

                {/* Stock Updated */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                        <Package className="w-4 h-4" />
                        Stock Updated
                    </div>
                    <p className={`font-medium flex items-center gap-2 ${returnData.stockUpdated ? 'text-green-600' : 'text-gray-500'}`}>
                        {returnData.stockUpdated ? (
                            <><CheckCircle className="w-4 h-4" /> Yes</>
                        ) : (
                            <><XCircle className="w-4 h-4" /> No</>
                        )}
                    </p>
                </div>

                {/* Total */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                        <Calendar className="w-4 h-4" />
                        Total Amount
                    </div>
                    <p className="font-semibold text-lg text-gray-900 dark:text-white">
                        {formatCurrency(returnData.totalReturnAmount)}
                    </p>
                </div>
            </div>

            {/* Items Table */}
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 overflow-hidden mb-6">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                        <Package className="w-5 h-5" />
                        Returned Items ({items.length})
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
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Price</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Total</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {items.map((item, index) => (
                                <tr key={item._id || index}>
                                    <td className="px-6 py-4 text-sm text-gray-500">{index + 1}</td>
                                    <td className="px-6 py-4">
                                        <div className="font-medium text-gray-900 dark:text-white">{item.itemName || '-'}</div>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">{item.colorName || '-'}</td>
                                    <td className="px-6 py-4 text-sm text-right text-gray-900 dark:text-white">{item.returnQty}</td>
                                    <td className="px-6 py-4 text-sm text-right text-gray-600 dark:text-gray-400">{formatCurrency(item.returnPrice)}</td>
                                    <td className="px-6 py-4 text-sm text-right font-medium text-gray-900 dark:text-white">{formatCurrency(item.lineTotal || item.returnQty * item.returnPrice)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Totals */}
                <div className="px-6 py-4 bg-gray-50 dark:bg-gray-700/50 border-t border-gray-200 dark:border-gray-700">
                    <div className="max-w-xs ml-auto">
                        <div className="flex justify-between text-lg font-semibold">
                            <span className="text-gray-900 dark:text-white">Total Return Amount</span>
                            <span className="text-gray-900 dark:text-white">{formatCurrency(returnData.totalReturnAmount)}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Remarks */}
            {returnData.remarks && (
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Remarks</h3>
                    <p className="text-gray-900 dark:text-white">{returnData.remarks}</p>
                </div>
            )}
        </div>
    );
};

export default PurchaseReturnViewPage;
