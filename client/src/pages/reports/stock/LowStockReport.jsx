/**
 * LowStockReport
 * Low stock items alert report.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getCurrentStock } from '@/api/report.api';
import { getWarehouseSummary } from '@/api/warehouse.api';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import {
    ArrowLeft,
    AlertTriangle,
    Warehouse,
    CheckCircle
} from 'lucide-react';

const LowStockReport = () => {
    const [warehouseId, setWarehouseId] = useState('');

    // Fetch warehouses
    const { data: warehouseData } = useQuery({
        queryKey: ['warehouse-summary'],
        queryFn: getWarehouseSummary,
        staleTime: 5 * 60 * 1000
    });
    const warehouses = warehouseData?.data || [];

    // Fetch low stock items
    const { data, isLoading, error } = useQuery({
        queryKey: ['low-stock', warehouseId],
        queryFn: () => getCurrentStock({
            warehouseId: warehouseId || undefined,
            lowStockOnly: true,
            limit: 200
        }),
        staleTime: 60 * 1000
    });

    const lowStockItems = data?.data || [];

    return (
        <div>
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-4">
                <Link to="/reports" className="hover:text-gray-700 dark:hover:text-gray-200">Reports</Link>
                <span>/</span>
                <span>Low Stock Alert</span>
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
                        <AlertTriangle className="w-6 h-6 text-orange-600" />
                        Low Stock Alert
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                        Items below reorder level
                    </p>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50 mb-6 flex flex-wrap gap-4">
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

            {/* Alert Summary */}
            <div className="bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/30 rounded-xl p-4 mb-6 flex items-center gap-3">
                <AlertTriangle className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                <div>
                    <p className="font-semibold text-orange-800 dark:text-orange-300">
                        {lowStockItems.length} item{lowStockItems.length !== 1 ? 's' : ''} below reorder level
                    </p>
                    <p className="text-sm text-orange-600 dark:text-orange-400">
                        Consider restocking these items soon
                    </p>
                </div>
            </div>

            {/* Content */}
            {isLoading ? (
                <TableSkeleton rows={10} />
            ) : error ? (
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-6 text-center text-red-600 dark:text-red-400">
                    Failed to load report
                </div>
            ) : lowStockItems.length === 0 ? (
                <div className="bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30 rounded-xl p-8 text-center">
                    <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-600 dark:text-green-400" />
                    <h3 className="text-lg font-semibold text-green-800 dark:text-green-300 mb-2">All Stock Levels OK</h3>
                    <p className="text-green-600 dark:text-green-400">No items are below reorder levels.</p>
                </div>
            ) : (
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 dark:bg-gray-700/50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Product</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Color</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Warehouse</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Current Qty</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Reorder Level</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Shortage</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                {lowStockItems.map((item, idx) => (
                                    <tr key={item._id || idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                        <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">
                                            {item.productName || item.product?.name || '-'}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <div
                                                    className="w-4 h-4 rounded-full border border-gray-300"
                                                    style={{ backgroundColor: item.colorHex || item.color?.hex || '#888' }}
                                                />
                                                <span className="text-sm text-gray-600 dark:text-gray-400">
                                                    {item.colorName || item.color?.name || '-'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                                            {item.warehouseName || item.warehouse?.warehouseName || '-'}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-right font-semibold text-red-600 dark:text-red-400">
                                            {item.quantity || 0}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-right text-gray-600 dark:text-gray-400">
                                            {item.reorderLevel || 5}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-right font-semibold text-orange-600 dark:text-orange-400">
                                            {Math.max(0, (item.reorderLevel || 5) - (item.quantity || 0))}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LowStockReport;
