/**
 * CurrentStockReport
 * Current stock summary.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getCurrentStock } from '@/api/report.api';
import { getWarehouseSummary } from '@/api/warehouse.api';
import { getCategories } from '@/api/category.api';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import {
    ArrowLeft,
    Boxes,
    Warehouse,
    Tag,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';

const CurrentStockReport = () => {
    const [warehouseId, setWarehouseId] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [page, setPage] = useState(0);
    const limit = 50;

    // Fetch warehouses
    const { data: warehouseData } = useQuery({
        queryKey: ['warehouse-summary'],
        queryFn: getWarehouseSummary,
        staleTime: 5 * 60 * 1000
    });
    const warehouses = warehouseData?.data || [];

    // Fetch categories
    const { data: categoryData } = useQuery({
        queryKey: ['categories'],
        queryFn: getCategories,
        staleTime: 5 * 60 * 1000
    });
    const categories = categoryData?.data || [];

    // Fetch current stock
    const { data, isLoading, error } = useQuery({
        queryKey: ['current-stock', warehouseId, categoryId],
        queryFn: () => getCurrentStock({
            warehouseId: warehouseId || undefined,
            categoryId: categoryId || undefined,
            limit
        }),
        staleTime: 60 * 1000
    });

    const stockItems = data?.data || [];
    const totalValue = stockItems.reduce((sum, item) => sum + ((item.quantity || 0) * (item.costPrice || item.price || 0)), 0);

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
                <span>Current Stock</span>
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
                        <Boxes className="w-6 h-6 text-purple-600" />
                        Current Stock
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                        Real-time inventory overview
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
                <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-gray-400" />
                    <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                    >
                        <option value="">All Categories</option>
                        {categories.map(c => (
                            <option key={c._id} value={c._id}>{c.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Items</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {stockItems.length}
                    </p>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Estimated Value</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {formatCurrency(totalValue)}
                    </p>
                </div>
            </div>

            {/* Content */}
            {isLoading ? (
                <TableSkeleton rows={15} />
            ) : error ? (
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-6 text-center text-red-600 dark:text-red-400">
                    Failed to load stock report
                </div>
            ) : stockItems.length === 0 ? (
                <EmptyState
                    icon={Boxes}
                    title="No Stock Found"
                    message="No inventory items match your filters."
                />
            ) : (
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 dark:bg-gray-700/50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Product</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Color</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Barcode</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Warehouse</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Quantity</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Value</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                {stockItems.map((item, idx) => (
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
                                        <td className="px-6 py-4 text-sm font-mono text-gray-600 dark:text-gray-400">
                                            {item.barcodeNumber || item.barcode || '-'}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                                            {item.warehouseName || item.warehouse?.warehouseName || '-'}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-right">
                                            <span className={`font-semibold ${(item.quantity || 0) <= (item.reorderLevel || 5)
                                                    ? 'text-red-600 dark:text-red-400'
                                                    : 'text-gray-900 dark:text-white'
                                                }`}>
                                                {item.quantity || 0}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-right font-semibold text-gray-900 dark:text-white">
                                            {formatCurrency((item.quantity || 0) * (item.costPrice || item.price || 0))}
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

export default CurrentStockReport;
