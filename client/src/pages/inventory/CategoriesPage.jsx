/**
 * Categories Page - Admin Only
 * List, create, edit, disable categories.
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Power, PowerOff, FolderOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import { categoryApi } from '@/api';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import ConfirmModal from '@/components/common/ConfirmModal';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import CategoryDrawer from '@/components/drawers/CategoryDrawer';

export default function CategoriesPage() {
    const queryClient = useQueryClient();
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [showDisabled, setShowDisabled] = useState(false);
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, category: null });

    // Fetch categories
    const { data, isLoading, error } = useQuery({
        queryKey: ['categories', { showDisabled }],
        queryFn: () => categoryApi.getAll({ includeDisabled: showDisabled }),
    });

    // Disable mutation
    const disableMutation = useMutation({
        mutationFn: (id) => categoryApi.disable(id),
        onSuccess: () => {
            toast.success('Category disabled successfully');
            queryClient.invalidateQueries({ queryKey: ['categories'] });
            setConfirmModal({ isOpen: false, category: null });
        },
        onError: (err) => {
            toast.error(err.message || 'Failed to disable category');
        },
    });

    // Enable mutation
    const enableMutation = useMutation({
        mutationFn: (id) => categoryApi.enable(id),
        onSuccess: () => {
            toast.success('Category enabled successfully');
            queryClient.invalidateQueries({ queryKey: ['categories'] });
        },
        onError: (err) => {
            toast.error(err.message || 'Failed to enable category');
        },
    });

    const handleCreate = () => {
        setEditingCategory(null);
        setDrawerOpen(true);
    };

    const handleEdit = (category) => {
        setEditingCategory(category);
        setDrawerOpen(true);
    };

    const handleToggleStatus = (category) => {
        if (category.isDisabled) {
            enableMutation.mutate(category._id);
        } else {
            setConfirmModal({ isOpen: true, category });
        }
    };

    const handleConfirmDisable = () => {
        if (confirmModal.category) {
            disableMutation.mutate(confirmModal.category._id);
        }
    };

    const handleDrawerClose = () => {
        setDrawerOpen(false);
        setEditingCategory(null);
    };

    const categories = data?.data || [];

    if (error) {
        return (
            <div className="p-6">
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg p-4 text-red-700 dark:text-red-400">
                    Failed to load categories: {error.message}
                </div>
            </div>
        );
    }

    return (
        <div className="p-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Categories</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">Organize your products into categories</p>
                </div>
                <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-sm text-gray-600">
                        <input
                            type="checkbox"
                            checked={showDisabled}
                            onChange={(e) => setShowDisabled(e.target.checked)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        Show disabled
                    </label>
                    <Button onClick={handleCreate} icon={Plus}>
                        Add Category
                    </Button>
                </div>
            </div>

            {/* Table */}
            {isLoading ? (
                <TableSkeleton rows={5} columns={4} />
            ) : categories.length === 0 ? (
                <EmptyState
                    icon={FolderOpen}
                    title="No categories found"
                    description={showDisabled ? "No categories exist yet." : "No active categories. Try showing disabled categories."}
                    actionLabel="Add Category"
                    onAction={handleCreate}
                />
            ) : (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700/50 overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700/50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    Category
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    Description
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
                            {categories.map((category) => (
                                <tr
                                    key={category._id}
                                    className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 ${category.isDisabled ? 'opacity-60' : ''}`}
                                >
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <div className="h-10 w-10 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                                                <FolderOpen className="text-gray-400" size={20} />
                                            </div>
                                            <div className="ml-3">
                                                <div className="font-medium text-gray-900 dark:text-white">{category.name}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-gray-600 dark:text-gray-400 text-sm">{category.description || '-'}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${category.isDisabled
                                            ? 'bg-red-100 dark:bg-red-500/20 text-red-800 dark:text-red-400'
                                            : 'bg-green-100 dark:bg-green-500/20 text-green-800 dark:text-green-400'
                                            }`}>
                                            {category.isDisabled ? 'Disabled' : 'Active'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <button
                                                onClick={() => handleEdit(category)}
                                                className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/20 rounded-lg transition-colors"
                                                title="Edit"
                                            >
                                                <Edit2 size={16} />
                                            </button>
                                            <button
                                                onClick={() => handleToggleStatus(category)}
                                                disabled={disableMutation.isPending || enableMutation.isPending}
                                                className={`p-2 rounded-lg transition-colors ${category.isDisabled
                                                    ? 'text-gray-500 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-500/20'
                                                    : 'text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/20'
                                                    }`}
                                                title={category.isDisabled ? 'Enable' : 'Disable'}
                                            >
                                                {category.isDisabled ? <Power size={16} /> : <PowerOff size={16} />}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Drawer */}
            <CategoryDrawer
                isOpen={drawerOpen}
                onClose={handleDrawerClose}
                category={editingCategory}
            />

            {/* Confirm Disable Modal */}
            <ConfirmModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal({ isOpen: false, category: null })}
                onConfirm={handleConfirmDisable}
                title="Disable Category?"
                message={`Disable "${confirmModal.category?.name}"? Products in this category will no longer appear in dropdowns.`}
                confirmLabel="Disable Category"
                cancelLabel="Cancel"
                variant="danger"
                isLoading={disableMutation.isPending}
            />
        </div>
    );
}
