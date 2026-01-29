/**
 * Product Drawer - Create Product
 */

import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { productApi, categoryApi } from '@/api';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';

export default function ProductDrawer({ isOpen, onClose, product }) {
    const queryClient = useQueryClient();
    const isEditing = !!product;

    const [formData, setFormData] = useState({
        name: '',
        code: '',
        categoryId: '',
        costPrice: '',
        sellingPrice: '',
        description: '',
        unit: 'pcs',
        minStock: '0',
        hsnCode: '',
        gstRate: '0',
    });
    const [errors, setErrors] = useState({});

    // Fetch categories
    const { data: categoriesData } = useQuery({
        queryKey: ['categories'],
        queryFn: () => categoryApi.getAll(),
        enabled: isOpen,
    });

    const categories = categoriesData?.data || [];

    // Reset form when drawer opens/closes or product changes
    useEffect(() => {
        if (isOpen) {
            if (product) {
                setFormData({
                    name: product.name || '',
                    code: product.code || '',
                    categoryId: product.category?._id || product.categoryId || '',
                    costPrice: product.costPrice?.toString() || '',
                    sellingPrice: product.sellingPrice?.toString() || '',
                    description: product.description || '',
                    unit: product.unit || 'pcs',
                    minStock: product.minStock?.toString() || '0',
                    hsnCode: product.hsnCode || '',
                    gstRate: product.gstRate?.toString() || '0',
                });
            } else {
                setFormData({
                    name: '',
                    code: '',
                    categoryId: '',
                    costPrice: '',
                    sellingPrice: '',
                    description: '',
                    unit: 'pcs',
                    minStock: '0',
                    hsnCode: '',
                    gstRate: '0',
                });
            }
            setErrors({});
        }
    }, [isOpen, product]);

    // Create mutation
    const createMutation = useMutation({
        mutationFn: (data) => productApi.create(data),
        onSuccess: () => {
            toast.success('Product created successfully');
            queryClient.invalidateQueries({ queryKey: ['products'] });
            onClose();
        },
        onError: (err) => {
            if (err.errors) {
                setErrors(err.errors);
            } else {
                toast.error(err.message || 'Failed to create product');
            }
        },
    });

    // Update mutation
    const updateMutation = useMutation({
        mutationFn: (data) => productApi.update(product._id, data),
        onSuccess: () => {
            toast.success('Product updated successfully');
            queryClient.invalidateQueries({ queryKey: ['products'] });
            queryClient.invalidateQueries({ queryKey: ['product', product._id] });
            onClose();
        },
        onError: (err) => {
            if (err.errors) {
                setErrors(err.errors);
            } else {
                toast.error(err.message || 'Failed to update product');
            }
        },
    });

    const isPending = createMutation.isPending || updateMutation.isPending;

    const validate = () => {
        const newErrors = {};
        if (!formData.name.trim()) {
            newErrors.name = 'Product name is required';
        }
        if (!formData.categoryId) {
            newErrors.categoryId = 'Category is required';
        }
        if (!formData.sellingPrice || parseFloat(formData.sellingPrice) < 0) {
            newErrors.sellingPrice = 'Valid selling price is required';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!validate()) return;

        const data = {
            name: formData.name.trim(),
            code: formData.code.trim() || undefined,
            categoryId: formData.categoryId,
            costPrice: parseFloat(formData.costPrice) || 0,
            sellingPrice: parseFloat(formData.sellingPrice),
            description: formData.description.trim() || undefined,
            unit: formData.unit,
            minStock: parseInt(formData.minStock, 10) || 0,
            hsnCode: formData.hsnCode.trim() || undefined,
            gstRate: parseFloat(formData.gstRate) || 0,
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
            {/* Backdrop - NO outside click close per enforcement rules */}
            <div
                className="fixed inset-0 bg-black/50 z-40 transition-opacity"
                aria-hidden="true"
            />

            {/* Drawer */}
            <div className="fixed right-0 top-0 h-full w-full max-w-lg bg-white dark:bg-gray-800 shadow-xl z-50 transform transition-transform">
                <div className="flex flex-col h-full">
                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {isEditing ? 'Edit Product' : 'Add Product'}
                        </h2>
                        <button
                            onClick={onClose}
                            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
                        <div className="flex-1 p-6 space-y-4 overflow-y-auto">
                            <Input
                                label="Product Name"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                error={errors.name}
                                placeholder="e.g., iPhone 15 Pro"
                                required
                            />

                            <div className="grid grid-cols-2 gap-4">
                                <Input
                                    label="Product Code"
                                    name="code"
                                    value={formData.code}
                                    onChange={handleChange}
                                    error={errors.code}
                                    placeholder="e.g., SKU001"
                                />

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Category <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        name="categoryId"
                                        value={formData.categoryId}
                                        onChange={handleChange}
                                        className={`w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${errors.categoryId ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                                            }`}
                                    >
                                        <option value="">Select Category</option>
                                        {categories.map((cat) => (
                                            <option key={cat._id} value={cat._id}>
                                                {cat.name}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.categoryId && (
                                        <p className="mt-1 text-sm text-red-500">{errors.categoryId}</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <Input
                                    label="Cost Price"
                                    name="costPrice"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={formData.costPrice}
                                    onChange={handleChange}
                                    error={errors.costPrice}
                                    placeholder="0.00"
                                />

                                <Input
                                    label="Selling Price"
                                    name="sellingPrice"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={formData.sellingPrice}
                                    onChange={handleChange}
                                    error={errors.sellingPrice}
                                    placeholder="0.00"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Unit
                                    </label>
                                    <select
                                        name="unit"
                                        value={formData.unit}
                                        onChange={handleChange}
                                        className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    >
                                        <option value="pcs">Pieces (pcs)</option>
                                        <option value="kg">Kilograms (kg)</option>
                                        <option value="g">Grams (g)</option>
                                        <option value="l">Liters (l)</option>
                                        <option value="ml">Milliliters (ml)</option>
                                        <option value="m">Meters (m)</option>
                                        <option value="box">Box</option>
                                        <option value="pack">Pack</option>
                                    </select>
                                </div>

                                <Input
                                    label="Minimum Stock"
                                    name="minStock"
                                    type="number"
                                    min="0"
                                    value={formData.minStock}
                                    onChange={handleChange}
                                    placeholder="0"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <Input
                                    label="HSN Code"
                                    name="hsnCode"
                                    value={formData.hsnCode}
                                    onChange={handleChange}
                                    placeholder="e.g., 8517"
                                />

                                <Input
                                    label="GST Rate (%)"
                                    name="gstRate"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="100"
                                    value={formData.gstRate}
                                    onChange={handleChange}
                                    placeholder="0"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Description
                                </label>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    placeholder="Optional product description"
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
