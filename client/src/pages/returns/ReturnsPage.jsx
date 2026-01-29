/**
 * ReturnsPage
 * Unified returns page with tabs for Sales and Purchase returns.
 */

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { getSalesReturns } from '@/api/salesReturn.api';
import { getPurchaseReturns } from '@/api/purchaseReturn.api';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import {
    RotateCcw,
    Plus,
    Eye,
    Calendar,
    Filter,
    ChevronLeft,
    ChevronRight,
    ShoppingCart,
    ShoppingBag
} from 'lucide-react';

const ReturnsPage = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = searchParams.get('tab') || 'sales';

    const [filters, setFilters] = useState({
        startDate: '',
        endDate: ''
    });
    const [page, setPage] = useState(0);
    const limit = 20;

    // Fetch sales returns
    const {
        data: salesData,
        isLoading: salesLoading,
        error: salesError
    } = useQuery({
        queryKey: ['sales-returns', filters, page],
        queryFn: () => getSalesReturns({
            startDate: filters.startDate || undefined,
            endDate: filters.endDate || undefined,
            limit,
            skip: page * limit
        }),
        enabled: activeTab === 'sales',
        staleTime: 30 * 1000
    });

    // Fetch purchase returns
    const {
        data: purchaseData,
        isLoading: purchaseLoading,
        error: purchaseError
    } = useQuery({
        queryKey: ['purchase-returns', filters, page],
        queryFn: () => getPurchaseReturns({
            startDate: filters.startDate || undefined,
            endDate: filters.endDate || undefined,
            limit,
            skip: page * limit
        }),
        enabled: activeTab === 'purchase',
        staleTime: 30 * 1000
    });

    const salesReturns = salesData?.data || [];
    const purchaseReturns = purchaseData?.data || [];
    const salesTotal = salesData?.pagination?.total || 0;
    const purchaseTotal = purchaseData?.pagination?.total || 0;

    const currentData = activeTab === 'sales' ? salesReturns : purchaseReturns;
    const isLoading = activeTab === 'sales' ? salesLoading : purchaseLoading;
    const error = activeTab === 'sales' ? salesError : purchaseError;
    const total = activeTab === 'sales' ? salesTotal : purchaseTotal;
    const totalPages = Math.ceil(total / limit);

    // Switch tab
    const switchTab = (tab) => {
        setSearchParams({ tab });
        setPage(0);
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
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <RotateCcw className="w-6 h-6" />
                        Returns
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
                        Manage sales and purchase returns
                    </p>
                </div>
                <div className="flex gap-2">
                    <Link
                        to="/returns/sales/new"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        Sales Return
                    </Link>
                    <Link
                        to="/returns/purchase/new"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        Purchase Return
                    </Link>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6">
                <button
                    onClick={() => switchTab('sales')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${activeTab === 'sales'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                        }`}
                >
                    <ShoppingCart className="w-4 h-4" />
                    Sales Returns
                </button>
                <button
                    onClick={() => switchTab('purchase')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${activeTab === 'purchase'
                            ? 'bg-green-600 text-white'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                        }`}
                >
                    <ShoppingBag className="w-4 h-4" />
                    Purchase Returns
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50 mb-6 shadow-sm">
                <div className="flex items-center gap-2 mb-3 text-gray-700 dark:text-gray-300">
                    <Filter className="w-4 h-4" />
                    <span className="font-medium text-sm">Filters</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="date"
                            value={filters.startDate}
                            onChange={(e) => { setFilters(f => ({ ...f, startDate: e.target.value })); setPage(0); }}
                            className="w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm"
                            placeholder="Start Date"
                        />
                    </div>
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="date"
                            value={filters.endDate}
                            onChange={(e) => { setFilters(f => ({ ...f, endDate: e.target.value })); setPage(0); }}
                            className="w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm"
                            placeholder="End Date"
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
                            Failed to load returns: {error.message || 'Unknown error'}
                        </p>
                    </div>
                ) : currentData.length === 0 ? (
                    <div className="p-8">
                        <EmptyState
                            icon={RotateCcw}
                            title={`No ${activeTab === 'sales' ? 'Sales' : 'Purchase'} Returns`}
                            message="No returns found for the selected filters."
                            action={{
                                label: `New ${activeTab === 'sales' ? 'Sales' : 'Purchase'} Return`,
                                onClick: () => navigate(activeTab === 'sales' ? '/returns/sales/new' : '/returns/purchase/new')
                            }}
                        />
                    </div>
                ) : activeTab === 'sales' ? (
                    /* Sales Returns Table */
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 dark:bg-gray-700/50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Return #</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Original Invoice</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Customer</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Total</th>
                                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {salesReturns.map((ret) => (
                                        <tr key={ret._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                                                    {ret.returnNumber || '-'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                                {formatDate(ret.returnDate)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                                {ret.originalInvoiceId?.invoiceNumber || '-'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                                {ret.customerId?.customerName || ret.customerName || 'Walk-in'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                                                    {formatCurrency(ret.totalReturnAmount)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                                <Link
                                                    to={`/returns/sales/${ret._id}`}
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
                    </>
                ) : (
                    /* Purchase Returns Table */
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 dark:bg-gray-700/50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Return #</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Original Purchase</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Supplier</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Total</th>
                                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {purchaseReturns.map((ret) => (
                                        <tr key={ret._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="text-sm font-medium text-green-600 dark:text-green-400">
                                                    {ret.returnNumber || '-'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                                {formatDate(ret.returnDate)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                                                {ret.originalPurchaseId?.purchaseNumber || '-'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                                {ret.supplierId?.supplierName || ret.supplierName || 'N/A'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                                                    {formatCurrency(ret.totalReturnAmount)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                                <Link
                                                    to={`/returns/purchase/${ret._id}`}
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
                    </>
                )}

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
            </div>
        </div>
    );
};

export default ReturnsPage;
