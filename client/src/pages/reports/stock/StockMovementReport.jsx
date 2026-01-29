/**
 * StockMovementReport
 * Stock movement audit report (Admin only).
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getStockMovement } from '@/api/report.api';
import { getWarehouseSummary } from '@/api/warehouse.api';
import { useAuth } from '@/context/AuthContext';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import {
    ArrowLeft,
    Activity,
    Calendar,
    Warehouse,
    ArrowUpRight,
    ArrowDownRight,
    RefreshCw,
    ShieldAlert
} from 'lucide-react';

const TRANSACTION_TYPES = [
    { value: '', label: 'All Types' },
    { value: 'IN', label: 'Stock In' },
    { value: 'OUT', label: 'Stock Out' },
    { value: 'ADJUSTMENT', label: 'Adjustment' },
    { value: 'SALE', label: 'Sale' },
    { value: 'PURCHASE', label: 'Purchase' },
    { value: 'SALES_RETURN', label: 'Sales Return' },
    { value: 'PURCHASE_RETURN', label: 'Purchase Return' },
    { value: 'TRANSFER_IN', label: 'Transfer In' },
    { value: 'TRANSFER_OUT', label: 'Transfer Out' }
];

const StockMovementReport = () => {
    const { isAdmin } = useAuth();

    // Default: last 7 days
    const [startDate, setStartDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() - 7);
        return d.toISOString().split('T')[0];
    });
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [warehouseId, setWarehouseId] = useState('');
    const [transactionType, setTransactionType] = useState('');

    // Fetch warehouses
    const { data: warehouseData } = useQuery({
        queryKey: ['warehouse-summary'],
        queryFn: getWarehouseSummary,
        staleTime: 5 * 60 * 1000
    });
    const warehouses = warehouseData?.data || [];

    // Fetch stock movement
    const { data, isLoading, error } = useQuery({
        queryKey: ['stock-movement', startDate, endDate, warehouseId, transactionType],
        queryFn: () => getStockMovement({
            startDate,
            endDate,
            warehouseId: warehouseId || undefined,
            transactionType: transactionType || undefined
        }),
        staleTime: 60 * 1000,
        enabled: isAdmin
    });

    const movements = data?.data || [];

    // Format date
    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Get transaction icon and color
    const getTransactionStyle = (type) => {
        const inTypes = ['IN', 'PURCHASE', 'SALES_RETURN', 'TRANSFER_IN'];
        const outTypes = ['OUT', 'SALE', 'PURCHASE_RETURN', 'TRANSFER_OUT'];

        if (inTypes.includes(type)) {
            return { icon: ArrowDownRight, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-500/20' };
        }
        if (outTypes.includes(type)) {
            return { icon: ArrowUpRight, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-500/20' };
        }
        return { icon: RefreshCw, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-500/20' };
    };

    // Admin check
    if (!isAdmin) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
                <ShieldAlert className="w-16 h-16 text-red-500 mb-4" />
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Access Denied</h2>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                    Stock movement report is only available to administrators.
                </p>
                <Link to="/reports" className="text-blue-600 hover:underline">
                    Back to Reports
                </Link>
            </div>
        );
    }

    return (
        <div>
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-4">
                <Link to="/reports" className="hover:text-gray-700 dark:hover:text-gray-200">Reports</Link>
                <span>/</span>
                <span>Stock Movement</span>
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
                        <Activity className="w-6 h-6 text-purple-600" />
                        Stock Movement
                        <span className="ml-2 px-2 py-1 bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 text-xs font-medium rounded">
                            Admin Only
                        </span>
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                        Audit trail of all stock changes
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
                        value={transactionType}
                        onChange={(e) => setTransactionType(e.target.value)}
                        className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                    >
                        {TRANSACTION_TYPES.map(t => (
                            <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Content */}
            {isLoading ? (
                <TableSkeleton rows={15} />
            ) : error ? (
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-6 text-center text-red-600 dark:text-red-400">
                    Failed to load report
                </div>
            ) : movements.length === 0 ? (
                <EmptyState
                    icon={Activity}
                    title="No Movements"
                    message="No stock movements found for this period."
                />
            ) : (
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 dark:bg-gray-700/50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Product</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Warehouse</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Qty Change</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">User</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                {movements.map((movement, idx) => {
                                    const style = getTransactionStyle(movement.transactionType || movement.type);
                                    const Icon = style.icon;
                                    return (
                                        <tr key={movement._id || idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                            <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                                                {formatDate(movement.createdAt || movement.date)}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    <div className={`p-1.5 rounded ${style.bg}`}>
                                                        <Icon className={`w-3.5 h-3.5 ${style.color}`} />
                                                    </div>
                                                    <span className={`text-sm font-medium ${style.color}`}>
                                                        {movement.transactionType || movement.type}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                                                {movement.productName || movement.product?.name || '-'}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                                                {movement.warehouseName || movement.warehouse?.warehouseName || '-'}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-right font-semibold">
                                                <span className={style.color}>
                                                    {movement.quantityChange > 0 ? '+' : ''}{movement.quantityChange || movement.quantity || 0}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                                                {movement.createdBy?.name || movement.user || '-'}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StockMovementReport;
