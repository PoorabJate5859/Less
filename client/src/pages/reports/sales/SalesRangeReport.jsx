/**
 * SalesRangeReport
 * Sales by date range report.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getSalesRange } from '@/api/report.api';
import { getWarehouseSummary } from '@/api/warehouse.api';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import {
    ArrowLeft,
    Calendar,
    ShoppingCart,
    Warehouse,
    TrendingUp
} from 'lucide-react';

const SalesRangeReport = () => {
    // Default: last 30 days
    const [startDate, setStartDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() - 30);
        return d.toISOString().split('T')[0];
    });
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [warehouseId, setWarehouseId] = useState('');
    const [groupBy, setGroupBy] = useState('day');

    // Fetch warehouses
    const { data: warehouseData } = useQuery({
        queryKey: ['warehouse-summary'],
        queryFn: getWarehouseSummary,
        staleTime: 5 * 60 * 1000
    });
    const warehouses = warehouseData?.data || [];

    // Fetch sales range
    const { data, isLoading, error } = useQuery({
        queryKey: ['sales-range', startDate, endDate, warehouseId, groupBy],
        queryFn: () => getSalesRange({
            startDate,
            endDate,
            warehouseId: warehouseId || undefined,
            groupBy
        }),
        staleTime: 60 * 1000
    });

    const report = data?.data || {};
    const salesData = report.data || [];

    // Format currency
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0
        }).format(amount || 0);
    };

    // Format date
    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    return (
        <div>
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-4">
                <Link to="/reports" className="hover:text-gray-700 dark:hover:text-gray-200">Reports</Link>
                <span>/</span>
                <span>Sales by Date Range</span>
            </div>

            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
                <Link
                    to="/reports"
                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <TrendingUp className="w-6 h-6 text-blue-600" />
                        Sales by Date Range
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                        Sales trends over time
                    </p>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50 mb-6 flex flex-wrap gap-4">
                <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                    />
                    <span className="text-gray-400">to</span>
                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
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
                <div className="flex items-center gap-2">
                    <select
                        value={groupBy}
                        onChange={(e) => setGroupBy(e.target.value)}
                        className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                    >
                        <option value="day">Group by Day</option>
                        <option value="month">Group by Month</option>
                    </select>
                </div>
            </div>

            {/* Content */}
            {isLoading ? (
                <TableSkeleton rows={10} />
            ) : error ? (
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-6 text-center text-red-600 dark:text-red-400">
                    Failed to load report
                </div>
            ) : salesData.length === 0 ? (
                <EmptyState
                    icon={ShoppingCart}
                    title="No Sales Data"
                    message="No sales recorded for this period."
                />
            ) : (
                <>
                    {/* Summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Sales</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {formatCurrency(report.totalSales || salesData.reduce((s, d) => s + (d.total || 0), 0))}
                            </p>
                        </div>
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Invoices</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {report.totalInvoices || salesData.reduce((s, d) => s + (d.count || 0), 0)}
                            </p>
                        </div>
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Avg per Day</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {formatCurrency((report.totalSales || salesData.reduce((s, d) => s + (d.total || 0), 0)) / (salesData.length || 1))}
                            </p>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 dark:bg-gray-700/50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Invoices</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Items</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Total</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {salesData.map((row, idx) => (
                                        <tr key={row._id || idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                            <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                                                {row._id?.date || row.date || formatDate(row._id)}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-right text-gray-600 dark:text-gray-400">
                                                {row.count || row.invoices || 0}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-right text-gray-600 dark:text-gray-400">
                                                {row.items || row.quantity || 0}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-right font-semibold text-gray-900 dark:text-white">
                                                {formatCurrency(row.total || row.sales)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default SalesRangeReport;
