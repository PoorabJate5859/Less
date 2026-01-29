/**
 * Category Drawer - Create/Edit Category
 */

import { useState, useEffect, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { categoryApi } from '@/api';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';

export default function CategoryDrawer({ isOpen, onClose, category }) {
    const queryClient = useQueryClient();
    const isEditing = !!category;
    const drawerRef = useRef(null);

    const [formData, setFormData] = useState({
        name: '',
        description: '',
    });
    const [errors, setErrors] = useState({});

    // Create mutation
    const createMutation = useMutation({
        mutationFn: (data) => categoryApi.create(data),
        onSuccess: () => {
            toast.success('Category created successfully');
            queryClient.invalidateQueries({ queryKey: ['categories'] });
            onClose();
        },
        onError: (err) => {
            if (err.errors) {
                setErrors(err.errors);
            } else {
                toast.error(err.message || 'Failed to create category');
            }
        },
    });

    // Update mutation
    const updateMutation = useMutation({
        mutationFn: (data) => categoryApi.update(category._id, data),
        onSuccess: () => {
            toast.success('Category updated successfully');
            queryClient.invalidateQueries({ queryKey: ['categories'] });
            onClose();
        },
        onError: (err) => {
            if (err.errors) {
                setErrors(err.errors);
            } else {
                toast.error(err.message || 'Failed to update category');
            }
        },
    });

    const isPending = createMutation.isPending || updateMutation.isPending;

    // Reset form when drawer opens/closes or category changes
    useEffect(() => {
        if (isOpen) {
            if (category) {
                setFormData({
                    name: category.name || '',
                    description: category.description || '',
                });
            } else {
                setFormData({ name: '', description: '' });
            }
            setErrors({});
        }
    }, [isOpen, category]);

    // ESC key and focus trap
    useEffect(() => {
        if (!isOpen) return;

        // Prevent body scroll
        document.body.style.overflow = 'hidden';

        // Focus first input
        const firstInput = drawerRef.current?.querySelector('input, textarea');
        firstInput?.focus();

        const handleKeyDown = (e) => {
            // Focus trap only - NO ESC close per enforcement rules
            if (e.key === 'Tab') {
                const focusableElements = drawerRef.current?.querySelectorAll(
                    'input:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
                );
                if (focusableElements && focusableElements.length > 0) {
                    const firstEl = focusableElements[0];
                    const lastEl = focusableElements[focusableElements.length - 1];

                    if (e.shiftKey && document.activeElement === firstEl) {
                        e.preventDefault();
                        lastEl.focus();
                    } else if (!e.shiftKey && document.activeElement === lastEl) {
                        e.preventDefault();
                        firstEl.focus();
                    }
                }
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
        };
    }, [isOpen, isPending, onClose]);

    const validate = () => {
        const newErrors = {};
        if (!formData.name.trim()) {
            newErrors.name = 'Category name is required';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!validate()) return;

        const data = {
            name: formData.name.trim(),
            description: formData.description.trim() || undefined,
        };

        if (isEditing) {
            updateMutation.mutate(data);
        } else {
            createMutation.mutate(data);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: undefined }));
        }
    };

    if (!isOpen) return null;

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/50 z-40 transition-opacity"
                aria-hidden="true"
            />

            {/* Drawer */}
            <div
                ref={drawerRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="drawer-title"
                className="fixed right-0 top-0 h-full w-full max-w-md bg-white dark:bg-gray-800 shadow-xl z-50 transform transition-transform"
            >
                <div className="flex flex-col h-full">
                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                        <h2 id="drawer-title" className="text-lg font-semibold text-gray-900 dark:text-white">
                            {isEditing ? 'Edit Category' : 'Add Category'}
                        </h2>
                        <button
                            onClick={onClose}
                            disabled={isPending}
                            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50"
                            aria-label="Close drawer"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
                        <div className="flex-1 p-6 space-y-4 overflow-y-auto">
                            <Input
                                label="Category Name"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                error={errors.name}
                                placeholder="e.g., Electronics"
                                required
                            />

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Description
                                </label>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    placeholder="Optional description for this category"
                                    rows={3}
                                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                                />
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex justify-end gap-3">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onClose}
                                disabled={isPending}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" loading={isPending}>
                                {isEditing ? 'Update' : 'Create'}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
}
