/**
 * SalesDailyReport
 * Daily sales summary report.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getSalesDaily } from '@/api/report.api';
import { getWarehouseSummary } from '@/api/warehouse.api';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import {
    ArrowLeft,
    Calendar,
    ShoppingCart,
    Warehouse,
    TrendingUp,
    Receipt,
    Users
} from 'lucide-react';

const SalesDailyReport = () => {
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [warehouseId, setWarehouseId] = useState('');

    // Fetch warehouses
    const { data: warehouseData } = useQuery({
        queryKey: ['warehouse-summary'],
        queryFn: getWarehouseSummary,
        staleTime: 5 * 60 * 1000
    });
    const warehouses = warehouseData?.data || [];

    // Fetch daily sales
    const { data, isLoading, error } = useQuery({
        queryKey: ['sales-daily', selectedDate, warehouseId],
        queryFn: () => getSalesDaily({
            date: selectedDate,
            warehouseId: warehouseId || undefined
        }),
        staleTime: 60 * 1000
    });

    const report = data?.data || {};

    // Format currency
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0
        }).format(amount || 0);
    };

    return (
        <div>
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-4">
                <Link to="/reports" className="hover:text-gray-700 dark:hover:text-gray-200">Reports</Link>
                <span>/</span>
                <span>Daily Sales</span>
            </div>

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div className="flex items-center gap-4">
                    <Link
                        to="/reports"
                        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            <ShoppingCart className="w-6 h-6 text-blue-600" />
                            Daily Sales Report
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400 text-sm">
                            Sales summary for a specific day
                        </p>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50 mb-6 flex flex-wrap gap-4">
                <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <Warehouse className="w-4 h-4 text-gray-400" />
                    <select
                        value={warehouseId}
                        onChange={(e) => setWarehouseId(e.target.value)}
                        className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                    >
                        <option value="">All Warehouses</option>
                        {warehouses.map(w => (
                            <option key={w.warehouseId} value={w.warehouseId}>{w.warehouseName}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Content */}
            {isLoading ? (
                <TableSkeleton rows={6} />
            ) : error ? (
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-6 text-center text-red-600 dark:text-red-400">
                    Failed to load report
                </div>
            ) : !report.totalSales && report.totalSales !== 0 ? (
                <EmptyState
                    icon={ShoppingCart}
                    title="No Sales Data"
                    message="No sales recorded for this date."
                />
            ) : (
                <>
                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                                <TrendingUp className="w-4 h-4" />
                                Total Sales
                            </div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {formatCurrency(report.totalSales)}
                            </p>
                        </div>
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                                <Receipt className="w-4 h-4" />
                                Invoices
                            </div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {report.invoiceCount || 0}
                            </p>
                        </div>
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                                <Users className="w-4 h-4" />
                                Avg per Invoice
                            </div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {formatCurrency(report.avgPerInvoice || 0)}
                            </p>
                        </div>
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-2">
                                <ShoppingCart className="w-4 h-4" />
                                Items Sold
                            </div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {report.itemsSold || 0}
                            </p>
                        </div>
                    </div>

                    {/* Top Products */}
                    {report.topProducts && report.topProducts.length > 0 && (
                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 overflow-hidden mb-6">
                            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                                <h2 className="font-semibold text-gray-900 dark:text-white">Top Products</h2>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gray-50 dark:bg-gray-700/50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">#</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Product</th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Qty Sold</th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Revenue</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                        {report.topProducts.map((product, idx) => (
                                            <tr key={product._id || idx}>
                                                <td className="px-6 py-4 text-sm text-gray-500">{idx + 1}</td>
                                                <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">{product.productName || product.name || '-'}</td>
                                                <td className="px-6 py-4 text-sm text-right text-gray-600 dark:text-gray-400">{product.quantity || product.qty || 0}</td>
                                                <td className="px-6 py-4 text-sm text-right font-semibold text-gray-900 dark:text-white">{formatCurrency(product.revenue || product.total)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Payment Method Breakdown */}
                    {report.byPaymentMethod && report.byPaymentMethod.length > 0 && (
                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                                <h2 className="font-semibold text-gray-900 dark:text-white">By Payment Method</h2>
                            </div>
                            <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
                                {report.byPaymentMethod.map((pm, idx) => (
                                    <div key={pm._id || idx} className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                                        <p className="text-sm text-gray-500 dark:text-gray-400">{pm._id || pm.method}</p>
                                        <p className="text-lg font-semibold text-gray-900 dark:text-white">{formatCurrency(pm.total)}</p>
                                        <p className="text-xs text-gray-400">{pm.count} txn</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default SalesDailyReport;
