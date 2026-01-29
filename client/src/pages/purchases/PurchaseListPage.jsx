/**
 * PurchaseListPage
 * List of purchase bills with filters.
 */

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { getPurchases } from '@/api/purchase.api';
import { getWarehouseSummary } from '@/api/warehouse.api';
import { getSuppliers } from '@/api/supplier.api';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import {
    ShoppingBag,
    Plus,
    Calendar,
    Eye,
    FileText,
    Filter,
    ChevronLeft,
    ChevronRight,
    Truck
} from 'lucide-react';

const PurchaseListPage = () => {
    const navigate = useNavigate();

    const [filters, setFilters] = useState({
        warehouseId: '',
        supplierId: '',
        status: '',
        startDate: '',
        endDate: ''
    });
    const [page, setPage] = useState(0);
    const limit = 20;

    // Fetch warehouses
    const { data: warehouseData } = useQuery({
        queryKey: ['warehouse-summary'],
        queryFn: getWarehouseSummary,
        staleTime: 5 * 60 * 1000
    });
    const warehouses = warehouseData?.data || [];

    // Fetch suppliers
    const { data: supplierData } = useQuery({
        queryKey: ['suppliers-list'],
        queryFn: () => getSuppliers({ limit: 100 }),
        staleTime: 5 * 60 * 1000
    });
    const suppliers = supplierData?.data || [];

    // Fetch purchases
    const { data, isLoading, error } = useQuery({
        queryKey: ['purchases', filters, page],
        queryFn: () => getPurchases({
            warehouseId: filters.warehouseId || undefined,
            supplierId: filters.supplierId || undefined,
            status: filters.status || undefined,
            startDate: filters.startDate || undefined,
            endDate: filters.endDate || undefined,
            limit,
            skip: page * limit
        }),
        staleTime: 30 * 1000
    });

    const purchases = data?.data || [];
    const total = data?.pagination?.total || 0;
    const totalPages = Math.ceil(total / limit);

    // Format date
    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    // Format currency
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0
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
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-700'}`}>
                {status?.replace('_', ' ') || 'Unknown'}
            </span>
        );
    };

    // Payment badge
    const PaymentBadge = ({ status }) => {
        const styles = {
            PAID: 'text-green-600 dark:text-green-400',
            PARTIAL: 'text-yellow-600 dark:text-yellow-400',
            PENDING: 'text-red-600 dark:text-red-400'
        };
        return (
            <span className={`text-sm font-medium ${styles[status] || ''}`}>
                {status || 'Unknown'}
            </span>
        );
    };

    return (
        <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Purchases</h1>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
                        View and manage purchase bills
                    </p>
                </div>
                <Link
                    to="/purchases/new"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                    <Plus className="w-5 h-5" />
                    New Purchase
                </Link>
            </div>

            {/* Filters */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50 mb-6 shadow-sm">
                <div className="flex items-center gap-2 mb-3 text-gray-700 dark:text-gray-300">
                    <Filter className="w-4 h-4" />
                    <span className="font-medium text-sm">Filters</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {/* Warehouse */}
                    <select
                        value={filters.warehouseId}
                        onChange={(e) => { setFilters(f => ({ ...f, warehouseId: e.target.value })); setPage(0); }}
                        className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm"
                    >
                        <option value="">All Warehouses</option>
                        {warehouses.map(w => (
                            <option key={w.warehouseId} value={w.warehouseId}>{w.warehouseName}</option>
                        ))}
                    </select>

                    {/* Supplier */}
                    <select
                        value={filters.supplierId}
                        onChange={(e) => { setFilters(f => ({ ...f, supplierId: e.target.value })); setPage(0); }}
                        className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm"
                    >
                        <option value="">All Suppliers</option>
                        {suppliers.map(s => (
                            <option key={s._id} value={s._id}>{s.supplierName}</option>
                        ))}
                    </select>

                    {/* Status */}
                    <select
                        value={filters.status}
                        onChange={(e) => { setFilters(f => ({ ...f, status: e.target.value })); setPage(0); }}
                        className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm"
                    >
                        <option value="">All Status</option>
                        <option value="ACTIVE">Active</option>
                        <option value="CANCELLED">Cancelled</option>
                        <option value="RETURNED">Returned</option>
                        <option value="PARTIALLY_RETURNED">Partially Returned</option>
                    </select>

                    {/* Start Date */}
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="date"
                            value={filters.startDate}
                            onChange={(e) => { setFilters(f => ({ ...f, startDate: e.target.value })); setPage(0); }}
                            className="w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm"
                        />
                    </div>

                    {/* End Date */}
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="date"
                            value={filters.endDate}
                            onChange={(e) => { setFilters(f => ({ ...f, endDate: e.target.value })); setPage(0); }}
                            className="w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm"
                        />
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 overflow-hidden shadow-sm">
                {isLoading ? (
                    <div className="p-4">
                        <TableSkeleton rows={8} />
                    </div>
                ) : error ? (
                    <div className="p-8 text-center">
                        <p className="text-red-500 dark:text-red-400">
                            Failed to load purchases: {error.message || 'Unknown error'}
                        </p>
                    </div>
                ) : purchases.length === 0 ? (
                    <div className="p-8">
                        <EmptyState
                            icon={FileText}
                            title="No Purchases Found"
                            message="No purchase bills match your filters."
                            action={{
                                label: 'New Purchase',
                                onClick: () => navigate('/purchases/new')
                            }}
                        />
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 dark:bg-gray-700/50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                            Purchase #
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                            Date
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                            Supplier
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                            Total
                                        </th>
                                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                            Payment
                                        </th>
                                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                            Status
                                        </th>
                                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {purchases.map((purchase) => (
                                        <tr key={purchase._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                                                    {purchase.purchaseNumber || '-'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                                {formatDate(purchase.purchaseDate)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center gap-2">
                                                    <Truck className="w-4 h-4 text-gray-400" />
                                                    <div>
                                                        <div className="text-sm text-gray-900 dark:text-white">
                                                            {purchase.supplierId?.supplierName || purchase.supplierName || 'Unknown'}
                                                        </div>
                                                        {purchase.supplierInvoiceNumber && (
                                                            <div className="text-xs text-gray-500">
                                                                Inv: {purchase.supplierInvoiceNumber}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                                                    {formatCurrency(purchase.grandTotal)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                                <PaymentBadge status={purchase.paymentStatus} />
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                                <StatusBadge status={purchase.status} />
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                                <Link
                                                    to={`/purchases/${purchase._id}`}
                                                    className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors inline-flex"
                                                    title="View"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-gray-700">
                                <span className="text-sm text-gray-600 dark:text-gray-400">
                                    Showing {page * limit + 1} - {Math.min((page + 1) * limit, total)} of {total}
                                </span>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setPage(p => Math.max(0, p - 1))}
                                        disabled={page === 0}
                                        className="p-2 rounded-lg border border-gray-300 dark:border-gray-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-700"
                                    >
                                        <ChevronLeft className="w-4 h-4" />
                                    </button>
                                    <span className="text-sm text-gray-600 dark:text-gray-400">
                                        Page {page + 1} of {totalPages}
                                    </span>
                                    <button
                                        onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                                        disabled={page >= totalPages - 1}
                                        className="p-2 rounded-lg border border-gray-300 dark:border-gray-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-700"
                                    >
                                        <ChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default PurchaseListPage;
