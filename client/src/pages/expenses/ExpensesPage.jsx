/**
 * ExpensesPage
 * Expense list with create drawer.
 * 
 * CRITICAL: No stock, no barcode. Financial only.
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { getExpenses, deleteExpense } from '@/api/expense.api';
import { getWarehouseSummary } from '@/api/warehouse.api';
import { useAuth } from '@/context/AuthContext';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import ExpenseDrawer from '@/components/drawers/ExpenseDrawer';
import toast from 'react-hot-toast';
import {
    Receipt,
    Plus,
    Eye,
    Edit2,
    Trash2,
    Calendar,
    Filter,
    ChevronLeft,
    ChevronRight,
    Warehouse,
    DollarSign,
    Search
} from 'lucide-react';

// Common expense categories
const EXPENSE_CATEGORIES = [
    'Rent',
    'Utilities',
    'Salary',
    'Transport',
    'Maintenance',
    'Office Supplies',
    'Marketing',
    'Insurance',
    'Taxes',
    'Miscellaneous'
];

const ExpensesPage = () => {
    const navigate = useNavigate();
    const { isAdmin } = useAuth();
    const queryClient = useQueryClient();

    // State
    const [filters, setFilters] = useState({
        warehouseId: '',
        expenseCategory: '',
        status: '',
        startDate: '',
        endDate: ''
    });
    const [page, setPage] = useState(0);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editingExpense, setEditingExpense] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const limit = 20;

    // Fetch warehouses
    const { data: warehouseData } = useQuery({
        queryKey: ['warehouse-summary'],
        queryFn: getWarehouseSummary,
        staleTime: 5 * 60 * 1000
    });
    const warehouses = warehouseData?.data || [];

    // Fetch expenses
    const { data, isLoading, error } = useQuery({
        queryKey: ['expenses', filters, page],
        queryFn: () => getExpenses({
            warehouseId: filters.warehouseId || undefined,
            expenseCategory: filters.expenseCategory || undefined,
            status: filters.status || undefined,
            startDate: filters.startDate || undefined,
            endDate: filters.endDate || undefined,
            limit,
            skip: page * limit
        }),
        staleTime: 30 * 1000
    });

    const expenses = data?.data || [];
    const total = data?.pagination?.total || 0;
    const totalPages = Math.ceil(total / limit);

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: deleteExpense,
        onSuccess: () => {
            toast.success('Expense deleted successfully');
            queryClient.invalidateQueries(['expenses']);
            setDeleteConfirm(null);
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to delete expense');
        }
    });

    // Handle new expense
    const handleNewExpense = () => {
        setEditingExpense(null);
        setDrawerOpen(true);
    };

    // Handle edit expense
    const handleEditExpense = (expense) => {
        setEditingExpense(expense);
        setDrawerOpen(true);
    };

    // Handle drawer close
    const handleDrawerClose = (success) => {
        setDrawerOpen(false);
        setEditingExpense(null);
        if (success) {
            queryClient.invalidateQueries(['expenses']);
        }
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

    // Status badge
    const StatusBadge = ({ status }) => {
        const styles = {
            ACTIVE: 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400',
            CANCELLED: 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400'
        };
        return (
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100'}`}>
                {status || 'Unknown'}
            </span>
        );
    };

    return (
        <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <Receipt className="w-6 h-6" />
                        Expenses
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
                        Track business expenses
                    </p>
                </div>
                <button
                    onClick={handleNewExpense}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors"
                >
                    <Plus className="w-4 h-4" />
                    New Expense
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50 mb-6 shadow-sm">
                <div className="flex items-center gap-2 mb-3 text-gray-700 dark:text-gray-300">
                    <Filter className="w-4 h-4" />
                    <span className="font-medium text-sm">Filters</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {/* Warehouse */}
                    <div className="relative">
                        <Warehouse className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <select
                            value={filters.warehouseId}
                            onChange={(e) => { setFilters(f => ({ ...f, warehouseId: e.target.value })); setPage(0); }}
                            className="w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm appearance-none"
                        >
                            <option value="">All Warehouses</option>
                            {warehouses.map(w => (
                                <option key={w.warehouseId} value={w.warehouseId}>{w.warehouseName}</option>
                            ))}
                        </select>
                    </div>

                    {/* Category */}
                    <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <select
                            value={filters.expenseCategory}
                            onChange={(e) => { setFilters(f => ({ ...f, expenseCategory: e.target.value })); setPage(0); }}
                            className="w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm appearance-none"
                        >
                            <option value="">All Categories</option>
                            {EXPENSE_CATEGORIES.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>

                    {/* Status */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <select
                            value={filters.status}
                            onChange={(e) => { setFilters(f => ({ ...f, status: e.target.value })); setPage(0); }}
                            className="w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm appearance-none"
                        >
                            <option value="">All Status</option>
                            <option value="ACTIVE">Active</option>
                            <option value="CANCELLED">Cancelled</option>
                        </select>
                    </div>

                    {/* Date From */}
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="date"
                            value={filters.startDate}
                            onChange={(e) => { setFilters(f => ({ ...f, startDate: e.target.value })); setPage(0); }}
                            className="w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm"
                        />
                    </div>

                    {/* Date To */}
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
                            Failed to load expenses: {error.message || 'Unknown error'}
                        </p>
                    </div>
                ) : expenses.length === 0 ? (
                    <div className="p-8">
                        <EmptyState
                            icon={Receipt}
                            title="No Expenses Found"
                            message="Start tracking your business expenses."
                            action={{
                                label: 'Add Expense',
                                onClick: handleNewExpense
                            }}
                        />
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 dark:bg-gray-700/50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Category</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Description</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Vendor</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Amount</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                {expenses.map((expense) => (
                                    <tr key={expense._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                            {formatDate(expense.expenseDate)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="px-2 py-1 bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-400 rounded-full text-xs font-medium">
                                                {expense.expenseCategory}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="text-sm text-gray-900 dark:text-white truncate max-w-xs">
                                                {expense.description}
                                            </p>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                            {expense.vendorName || '-'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                            <span className="text-sm font-semibold text-gray-900 dark:text-white">
                                                {formatCurrency(expense.amount)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            <StatusBadge status={expense.status} />
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <Link
                                                    to={`/expenses/${expense._id}`}
                                                    className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                                    title="View"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </Link>
                                                {expense.status === 'ACTIVE' && (
                                                    <>
                                                        <button
                                                            onClick={() => handleEditExpense(expense)}
                                                            className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                                            title="Edit"
                                                        >
                                                            <Edit2 className="w-4 h-4" />
                                                        </button>
                                                        {isAdmin && (
                                                            <button
                                                                onClick={() => setDeleteConfirm(expense)}
                                                                className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-500/20 rounded-lg transition-colors"
                                                                title="Delete"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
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

            {/* Expense Drawer */}
            <ExpenseDrawer
                isOpen={drawerOpen}
                onClose={handleDrawerClose}
                expense={editingExpense}
            />

            {/* Delete Confirmation Modal */}
            {deleteConfirm && (
                <>
                    <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setDeleteConfirm(null)} />
                    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full shadow-xl">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Delete Expense?</h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-6">
                                Are you sure you want to delete this expense of <strong>{formatCurrency(deleteConfirm.amount)}</strong>?
                                This action cannot be undone.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setDeleteConfirm(null)}
                                    className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => deleteMutation.mutate(deleteConfirm._id)}
                                    disabled={deleteMutation.isPending}
                                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 disabled:bg-red-400"
                                >
                                    {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default ExpensesPage;
