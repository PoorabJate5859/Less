/**
 * StockPage
 * Stock viewing with warehouse selector and product table.
 * 
 * RULES:
 * - BarcodeValue is NEVER shown
 * - Stock is READ-ONLY for Staff
 * - Admin can adjust stock
 */

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { getWarehouseSummary, getCurrentStock } from '@/api/warehouse.api';
import { getLowStockAlerts, adjustStock } from '@/api/stock.api';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import LowStockAlert from '@/components/common/LowStockAlert';
import StockAdjustmentDrawer from '@/components/drawers/StockAdjustmentDrawer';
import {
    Warehouse,
    Package,
    Search,
    AlertTriangle,
    Edit,
    RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';

const StockPage = () => {
    const { isAdmin } = useAuth();
    const queryClient = useQueryClient();

    const [selectedWarehouse, setSelectedWarehouse] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [showLowStockOnly, setShowLowStockOnly] = useState(false);
    const [adjustmentDrawer, setAdjustmentDrawer] = useState({ open: false, item: null });

    // Fetch warehouse summary
    const {
        data: warehouseData,
        isLoading: warehousesLoading,
        error: warehouseError
    } = useQuery({
        queryKey: ['warehouse-summary'],
        queryFn: getWarehouseSummary,
        staleTime: 5 * 60 * 1000 // 5 minutes
    });

    const warehouses = warehouseData?.data || [];

    // Set default warehouse when loaded
    useEffect(() => {
        if (warehouses.length > 0 && !selectedWarehouse) {
            setSelectedWarehouse(warehouses[0].warehouseId);
        }
    }, [warehouses, selectedWarehouse]);

    // Fetch current stock
    const {
        data: stockData,
        isLoading: stockLoading,
        error: stockError,
        refetch: refetchStock
    } = useQuery({
        queryKey: ['current-stock', selectedWarehouse, showLowStockOnly],
        queryFn: () => getCurrentStock({
            warehouseId: selectedWarehouse || undefined,
            lowStockOnly: showLowStockOnly || undefined,
            limit: 500
        }),
        enabled: warehouses.length > 0,
        staleTime: 30 * 1000 // 30 seconds
    });

    const stockItems = stockData?.data || [];

    // Filter stock by search query
    const filteredStock = stockItems.filter(item => {
        if (!searchQuery) return true;
        const query = searchQuery.toLowerCase();
        return (
            item.itemName?.toLowerCase().includes(query) ||
            item.itemCode?.toLowerCase().includes(query) ||
            item.colorName?.toLowerCase().includes(query)
        );
    });

    // Handle refresh
    const handleRefresh = () => {
        queryClient.invalidateQueries(['warehouse-summary']);
        queryClient.invalidateQueries(['current-stock']);
        toast.success('Stock data refreshed');
    };

    // Handle adjustment drawer
    const openAdjustmentDrawer = (item) => {
        setAdjustmentDrawer({ open: true, item });
    };

    const closeAdjustmentDrawer = () => {
        setAdjustmentDrawer({ open: false, item: null });
    };

    // Loading state
    if (warehousesLoading) {
        return (
            <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Stock Management</h1>
                <TableSkeleton rows={6} />
            </div>
        );
    }

    // Error state
    if (warehouseError) {
        return (
            <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Stock Management</h1>
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                    <p className="text-red-500 dark:text-red-400">
                        Failed to load warehouses: {warehouseError.message || 'Unknown error'}
                    </p>
                </div>
            </div>
        );
    }

    // Empty warehouses
    if (warehouses.length === 0) {
        return (
            <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Stock Management</h1>
                <EmptyState
                    icon={Warehouse}
                    title="No Warehouses Found"
                    message="No warehouse data is available. Please ensure stock has been added to the system."
                />
            </div>
        );
    }

    return (
        <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Stock Management</h1>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
                        View and {isAdmin ? 'adjust' : 'monitor'} inventory levels
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <LowStockAlert
                        warehouseId={selectedWarehouse}
                        onClick={() => setShowLowStockOnly(!showLowStockOnly)}
                    />
                    <button
                        onClick={handleRefresh}
                        className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                        title="Refresh"
                    >
                        <RefreshCw className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50 mb-6 shadow-sm">
                <div className="flex flex-col sm:flex-row gap-4">
                    {/* Warehouse Selector */}
                    <div className="flex-1 max-w-xs">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Warehouse
                        </label>
                        <div className="relative">
                            <Warehouse className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <select
                                value={selectedWarehouse}
                                onChange={(e) => setSelectedWarehouse(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            >
                                <option value="">All Warehouses</option>
                                {warehouses.map((w) => (
                                    <option key={w.warehouseId} value={w.warehouseId}>
                                        {w.warehouseName} ({w.totalStock} units)
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Search */}
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Search
                        </label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search by product, code, or color..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                        </div>
                    </div>

                    {/* Low Stock Toggle */}
                    <div className="flex items-end">
                        <button
                            onClick={() => setShowLowStockOnly(!showLowStockOnly)}
                            className={`px-4 py-2 rounded-lg border font-medium transition-colors ${showLowStockOnly
                                    ? 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400'
                                    : 'bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                                }`}
                        >
                            <AlertTriangle className="w-4 h-4 inline mr-2" />
                            Low Stock Only
                        </button>
                    </div>
                </div>
            </div>

            {/* Stock Table */}
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 overflow-hidden shadow-sm">
                {stockLoading ? (
                    <div className="p-4">
                        <TableSkeleton rows={8} />
                    </div>
                ) : stockError ? (
                    <div className="p-8 text-center">
                        <p className="text-red-500 dark:text-red-400">
                            Failed to load stock: {stockError.message || 'Unknown error'}
                        </p>
                    </div>
                ) : filteredStock.length === 0 ? (
                    <div className="p-8">
                        <EmptyState
                            icon={Package}
                            title="No Stock Found"
                            message={searchQuery
                                ? 'No items match your search criteria.'
                                : showLowStockOnly
                                    ? 'No low stock items found - great job!'
                                    : 'No stock data available.'
                            }
                        />
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 dark:bg-gray-700/50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Product
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Color
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Warehouse
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Stock
                                    </th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Status
                                    </th>
                                    {isAdmin && (
                                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            Actions
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                {filteredStock.map((item, index) => {
                                    const isLowStock = (item.currentStock || 0) <= 10;
                                    return (
                                        <tr key={`${item.barcodeId}-${item.warehouseId}-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div>
                                                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                                                        {item.itemName || 'Unknown'}
                                                    </div>
                                                    <div className="text-xs text-gray-500 dark:text-gray-400">
                                                        {item.itemCode || '-'}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center gap-2">
                                                    {item.colorCode && (
                                                        <span
                                                            className="w-4 h-4 rounded-full border border-gray-300 dark:border-gray-600"
                                                            style={{ backgroundColor: item.colorCode }}
                                                        />
                                                    )}
                                                    <span className="text-sm text-gray-700 dark:text-gray-300">
                                                        {item.colorName || '-'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                                {item.warehouseName || 'All'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <span className={`text-sm font-semibold ${isLowStock
                                                        ? 'text-red-600 dark:text-red-400'
                                                        : 'text-gray-900 dark:text-white'
                                                    }`}>
                                                    {item.currentStock ?? 0}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                                {isLowStock ? (
                                                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400">
                                                        <AlertTriangle className="w-3 h-3" />
                                                        Low
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex px-2 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400">
                                                        OK
                                                    </span>
                                                )}
                                            </td>
                                            {isAdmin && (
                                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                                    <button
                                                        onClick={() => openAdjustmentDrawer(item)}
                                                        className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-500/20 rounded-lg transition-colors"
                                                        title="Adjust Stock"
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Summary */}
            {!stockLoading && filteredStock.length > 0 && (
                <div className="mt-4 text-sm text-gray-500 dark:text-gray-400 text-right">
                    Showing {filteredStock.length} item{filteredStock.length !== 1 ? 's' : ''}
                    {searchQuery && ' (filtered)'}
                </div>
            )}

            {/* Adjustment Drawer */}
            {isAdmin && (
                <StockAdjustmentDrawer
                    isOpen={adjustmentDrawer.open}
                    onClose={closeAdjustmentDrawer}
                    item={adjustmentDrawer.item}
                    warehouseId={selectedWarehouse}
                    onSuccess={() => {
                        refetchStock();
                        closeAdjustmentDrawer();
                    }}
                />
            )}
        </div>
    );
};

export default StockPage;
