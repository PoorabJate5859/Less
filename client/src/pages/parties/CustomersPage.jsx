/**
 * CustomersPage
 * Full customer management with list, search, add/edit drawer.
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus, Search, Edit2, Eye, Phone, Mail, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { getCustomers } from '@/api/customer.api';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import Button from '@/components/common/Button';
import CustomerDrawer from '@/components/drawers/CustomerDrawer';

export default function CustomersPage() {
    const { isAdmin } = useAuth();
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState(null);

    // Fetch customers
    const { data, isLoading, isError, error } = useQuery({
        queryKey: ['customers', searchTerm],
        queryFn: () => getCustomers({ search: searchTerm || undefined }),
    });

    const customers = data?.data || [];

    const handleEdit = (customer) => {
        setSelectedCustomer(customer);
        setDrawerOpen(true);
    };

    const handleAdd = () => {
        setSelectedCustomer(null);
        setDrawerOpen(true);
    };

    const handleCloseDrawer = () => {
        setDrawerOpen(false);
        setSelectedCustomer(null);
    };

    // Error state
    if (isError) {
        return (
            <div className="p-6">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Customers</h1>
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                    <p className="text-red-600 dark:text-red-400">{error?.message || 'Failed to load customers'}</p>
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Customers</h1>

                <div className="flex items-center gap-3">
                    {/* Search */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search by name or phone..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 pr-4 py-2 w-64 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    {/* Add button (Admin only) */}
                    {isAdmin && (
                        <Button onClick={handleAdd}>
                            <Plus size={18} className="mr-1" />
                            Add Customer
                        </Button>
                    )}
                </div>
            </div>

            {/* Loading state */}
            {isLoading ? (
                <TableSkeleton rows={8} cols={5} />
            ) : customers.length === 0 ? (
                <EmptyState
                    title="No customers found"
                    description={searchTerm ? "Try adjusting your search" : "Add your first customer to get started"}
                    action={isAdmin ? { label: "Add Customer", onClick: handleAdd } : undefined}
                />
            ) : (
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Customer</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Contact</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Address</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total Sales</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Due Amount</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                {customers.map((customer) => (
                                    <tr key={customer._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                                        <td className="px-6 py-4">
                                            <div>
                                                <p className="text-sm font-medium text-gray-900 dark:text-white">{customer.name}</p>
                                                {customer.code && (
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">{customer.code}</p>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="space-y-1">
                                                {customer.phone && (
                                                    <p className="text-sm text-gray-600 dark:text-gray-300 flex items-center gap-1">
                                                        <Phone size={14} className="text-gray-400" />
                                                        {customer.phone}
                                                    </p>
                                                )}
                                                {customer.email && (
                                                    <p className="text-sm text-gray-600 dark:text-gray-300 flex items-center gap-1">
                                                        <Mail size={14} className="text-gray-400" />
                                                        {customer.email}
                                                    </p>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            {customer.address ? (
                                                <p className="text-sm text-gray-600 dark:text-gray-300 flex items-center gap-1">
                                                    <MapPin size={14} className="text-gray-400 flex-shrink-0" />
                                                    <span className="truncate max-w-[200px]">{customer.address}</span>
                                                </p>
                                            ) : (
                                                <span className="text-gray-400 dark:text-gray-500 text-sm">—</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                                                ₹{(customer.totalSales || 0).toLocaleString('en-IN')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className={`text-sm font-medium ${(customer.dueAmount || 0) > 0
                                                    ? 'text-red-600 dark:text-red-400'
                                                    : 'text-gray-900 dark:text-white'
                                                }`}>
                                                ₹{(customer.dueAmount || 0).toLocaleString('en-IN')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center justify-center gap-2">
                                                <Link
                                                    to={`/reports/sales/by-customer?customerId=${customer._id}`}
                                                    className="p-2 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                                                    title="View Sales History"
                                                    aria-label="View sales history"
                                                >
                                                    <Eye size={18} />
                                                </Link>
                                                {isAdmin && (
                                                    <button
                                                        onClick={() => handleEdit(customer)}
                                                        className="p-2 text-gray-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                                                        title="Edit Customer"
                                                        aria-label="Edit customer"
                                                    >
                                                        <Edit2 size={18} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Customer Drawer */}
            <CustomerDrawer
                isOpen={drawerOpen}
                onClose={handleCloseDrawer}
                customer={selectedCustomer}
            />
        </div>
    );
}
