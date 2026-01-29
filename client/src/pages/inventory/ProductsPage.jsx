/**
 * Products Page - List, search, filter products
 */

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, Package, Filter } from 'lucide-react';
import { productApi, categoryApi } from '@/api';
import { useAuth } from '@/context/AuthContext';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import ProductDrawer from '@/components/drawers/ProductDrawer';

export default function ProductsPage() {
    const navigate = useNavigate();
    const { isAdmin } = useAuth();
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [showDisabled, setShowDisabled] = useState(false);

    // Fetch products
    const { data, isLoading, error } = useQuery({
        queryKey: ['products', { search, category: categoryFilter, showDisabled }],
        queryFn: () => productApi.getAll({
            search: search || undefined,
            category: categoryFilter || undefined,
            includeDisabled: showDisabled,
        }),
    });

    // Fetch categories for filter
    const { data: categoriesData } = useQuery({
        queryKey: ['categories'],
        queryFn: () => categoryApi.getAll(),
    });

    const products = data?.data || [];
    const categories = categoriesData?.data || [];

    const handleCreate = () => {
        setDrawerOpen(true);
    };

    const handleView = (productId) => {
        navigate(`/inventory/products/${productId}`);
    };

    const handleDrawerClose = () => {
        setDrawerOpen(false);
    };


    return (
        <div className="p-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Products</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">Manage your product catalog</p>
                </div>
                {isAdmin && (
                    <Button onClick={handleCreate} icon={Plus}>
                        Add Product
                    </Button>
                )}
            </div>

            {/* Filters */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700/50 p-4 mb-6">
                <div className="flex flex-col md:flex-row gap-4">
                    {/* Search */}
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search by name or code..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>

                    {/* Category Filter */}
                    <div className="flex items-center gap-2">
                        <Filter size={18} className="text-gray-400" />
                        <select
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            className="px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            <option value="">All Categories</option>
                            {categories.map((cat) => (
                                <option key={cat._id} value={cat._id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Show disabled toggle */}
                    {isAdmin && (
                        <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            <input
                                type="checkbox"
                                checked={showDisabled}
                                onChange={(e) => setShowDisabled(e.target.checked)}
                                className="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500"
                            />
                            Show disabled
                        </label>
                    )}
                </div>
            </div>

            {/* Table */}
            {isLoading ? (
                <TableSkeleton rows={8} columns={5} />
            ) : error ? (
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg p-4 text-red-700 dark:text-red-400">
                    Failed to load products: {error.message}
                </div>
            ) : products.length === 0 ? (
                <EmptyState
                    icon={Package}
                    title="No products found"
                    description={search || categoryFilter ? "Try adjusting your filters" : "Add your first product to get started"}
                    actionLabel={isAdmin ? "Add Product" : undefined}
                    onAction={isAdmin ? handleCreate : undefined}
                />
            ) : (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700/50 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-700/50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Product
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Code
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Category
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Price
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {products.map((product) => (
                                    <tr
                                        key={product._id}
                                        className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer ${product.isDisabled ? 'opacity-60' : ''}`}
                                        onClick={() => handleView(product._id)}
                                    >
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="h-10 w-10 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                                                    <Package className="text-gray-400" size={20} />
                                                </div>
                                                <div className="ml-3">
                                                    <div className="font-medium text-gray-900 dark:text-white">{product.name}</div>
                                                    {product.colorCount > 0 && (
                                                        <div className="text-xs text-gray-500 dark:text-gray-400">
                                                            {product.colorCount} color{product.colorCount !== 1 ? 's' : ''}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-gray-600 dark:text-gray-400 font-mono text-sm">{product.code || '-'}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-gray-600 dark:text-gray-400">{product.category?.name || '-'}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-gray-900 dark:text-white font-medium">₹{product.sellingPrice?.toFixed(2) || '0.00'}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${product.isDisabled
                                                ? 'bg-red-100 dark:bg-red-500/20 text-red-800 dark:text-red-400'
                                                : 'bg-green-100 dark:bg-green-500/20 text-green-800 dark:text-green-400'
                                                }`}>
                                                {product.isDisabled ? 'Disabled' : 'Active'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleView(product._id);
                                                }}
                                                className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/20 rounded-lg transition-colors"
                                                title="View Details"
                                            >
                                                <Eye size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Create Drawer */}
            {isAdmin && (
                <ProductDrawer
                    isOpen={drawerOpen}
                    onClose={handleDrawerClose}
                />
            )}
        </div>
    );
}
