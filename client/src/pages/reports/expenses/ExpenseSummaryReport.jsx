/**
 * ExpenseSummaryReport
 * Expense summary by category.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getExpenseSummary } from '@/api/report.api';
import { getWarehouseSummary } from '@/api/warehouse.api';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import {
    ArrowLeft,
    Receipt,
    Calendar,
    Warehouse,
    PieChart
} from 'lucide-react';

const ExpenseSummaryReport = () => {
    // Default: last 30 days
    const [startDate, setStartDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() - 30);
        return d.toISOString().split('T')[0];
    });
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [warehouseId, setWarehouseId] = useState('');

    // Fetch warehouses
    const { data: warehouseData } = useQuery({
        queryKey: ['warehouse-summary'],
        queryFn: getWarehouseSummary,
        staleTime: 5 * 60 * 1000
    });
    const warehouses = warehouseData?.data || [];

    // Fetch expense summary
    const { data, isLoading, error } = useQuery({
        queryKey: ['expense-summary', startDate, endDate, warehouseId],
        queryFn: () => getExpenseSummary({
            startDate,
            endDate,
            warehouseId: warehouseId || undefined
        }),
        staleTime: 60 * 1000
    });

    const categories = data?.data || [];
    const totalExpenses = categories.reduce((sum, cat) => sum + (cat.total || 0), 0);

    // Format currency
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0
        }).format(amount || 0);
    };

    // Category colors
    const categoryColors = [
        'bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500',
        'bg-red-500', 'bg-yellow-500', 'bg-pink-500', 'bg-indigo-500',
        'bg-teal-500', 'bg-cyan-500'
    ];

    return (
        <div>
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-4">
                <Link to="/reports" className="hover:text-gray-700 dark:hover:text-gray-200">Reports</Link>
                <span>/</span>
                <span>Expense Summary</span>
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
                        <Receipt className="w-6 h-6 text-orange-600" />
                        Expense Summary
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                        Expenses by category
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
            </div>

            {/* Total Summary */}
            <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl p-6 mb-6 text-white">
                <p className="text-orange-100 mb-1">Total Expenses</p>
                <p className="text-4xl font-bold">{formatCurrency(totalExpenses)}</p>
                <p className="text-orange-200 text-sm mt-2">
                    {categories.length} categories • {startDate} to {endDate}
                </p>
            </div>

            {/* Content */}
            {isLoading ? (
                <TableSkeleton rows={8} />
            ) : error ? (
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-6 text-center text-red-600 dark:text-red-400">
                    Failed to load report
                </div>
            ) : categories.length === 0 ? (
                <EmptyState
                    icon={Receipt}
                    title="No Expenses"
                    message="No expenses recorded for this period."
                />
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Table */}
                    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                            <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                                <PieChart className="w-4 h-4" />
                                By Category
                            </h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 dark:bg-gray-700/50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Category</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Count</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Total</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">%</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {categories.map((cat, idx) => (
                                        <tr key={cat._id || idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <div className={`w-3 h-3 rounded-full ${categoryColors[idx % categoryColors.length]}`} />
                                                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                                                        {cat._id || cat.category || 'Other'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-right text-gray-600 dark:text-gray-400">
                                                {cat.count || 0}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-right font-semibold text-gray-900 dark:text-white">
                                                {formatCurrency(cat.total)}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-right text-gray-600 dark:text-gray-400">
                                                {totalExpenses > 0 ? ((cat.total / totalExpenses) * 100).toFixed(1) : 0}%
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Visual Breakdown */}
                    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-6">
                        <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Distribution</h2>
                        <div className="space-y-3">
                            {categories.map((cat, idx) => {
                                const percentage = totalExpenses > 0 ? (cat.total / totalExpenses) * 100 : 0;
                                return (
                                    <div key={cat._id || idx}>
                                        <div className="flex justify-between text-sm mb-1">
                                            <span className="text-gray-700 dark:text-gray-300">{cat._id || cat.category || 'Other'}</span>
                                            <span className="text-gray-500">{formatCurrency(cat.total)}</span>
                                        </div>
                                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                            <div
                                                className={`h-2 rounded-full ${categoryColors[idx % categoryColors.length]}`}
                                                style={{ width: `${percentage}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ExpenseSummaryReport;
