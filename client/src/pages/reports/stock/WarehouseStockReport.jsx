/**
 * WarehouseStockReport
 * Warehouse-wise stock summary.
 */

import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getWarehouseStockSummary } from '@/api/report.api';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import {
    ArrowLeft,
    Warehouse,
    Boxes
} from 'lucide-react';

const WarehouseStockReport = () => {
    // Fetch warehouse stock summary
    const { data, isLoading, error } = useQuery({
        queryKey: ['warehouse-stock-summary'],
        queryFn: getWarehouseStockSummary,
        staleTime: 60 * 1000
    });

    const warehouses = data?.data || [];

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
                <span>Warehouse Summary</span>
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
                        <Warehouse className="w-6 h-6 text-purple-600" />
                        Warehouse Stock Summary
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                        Stock distribution across warehouses
                    </p>
                </div>
            </div>

            {/* Content */}
            {isLoading ? (
                <TableSkeleton rows={5} />
            ) : error ? (
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-6 text-center text-red-600 dark:text-red-400">
                    Failed to load report
                </div>
            ) : warehouses.length === 0 ? (
                <EmptyState
                    icon={Warehouse}
                    title="No Warehouses"
                    message="No warehouse data available."
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {warehouses.map((warehouse, idx) => (
                        <div
                            key={warehouse._id || idx}
                            className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-6"
                        >
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-3 bg-purple-100 dark:bg-purple-500/20 rounded-lg">
                                    <Warehouse className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-900 dark:text-white">
                                        {warehouse.warehouseName || warehouse.name || 'Unknown'}
                                    </h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        {warehouse.location || 'No location'}
                                    </p>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                        {warehouse.uniqueItems || warehouse.itemCount || 0}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">Unique Items</p>
                                </div>
                                <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                        {warehouse.totalQuantity || warehouse.quantity || 0}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">Total Qty</p>
                                </div>
                            </div>
                            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-gray-500 dark:text-gray-400">Estimated Value</span>
                                    <span className="font-semibold text-gray-900 dark:text-white">
                                        {formatCurrency(warehouse.totalValue || warehouse.value || 0)}
                                    </span>
                                </div>
                                {(warehouse.lowStockCount || warehouse.lowStock) > 0 && (
                                    <div className="flex justify-between items-center mt-2">
                                        <span className="text-sm text-orange-500">Low Stock Items</span>
                                        <span className="font-semibold text-orange-600 dark:text-orange-400">
                                            {warehouse.lowStockCount || warehouse.lowStock || 0}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default WarehouseStockReport;
