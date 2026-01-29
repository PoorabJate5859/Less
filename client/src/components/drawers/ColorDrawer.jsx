/**
 * Color Drawer - Create/Edit Color for Product
 * Creates barcode automatically on color creation
 */

import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { colorApi } from '@/api';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';

// Common color presets
const COLOR_PRESETS = [
    { name: 'Red', hex: '#EF4444' },
    { name: 'Orange', hex: '#F97316' },
    { name: 'Yellow', hex: '#EAB308' },
    { name: 'Green', hex: '#22C55E' },
    { name: 'Blue', hex: '#3B82F6' },
    { name: 'Purple', hex: '#A855F7' },
    { name: 'Pink', hex: '#EC4899' },
    { name: 'Black', hex: '#171717' },
    { name: 'White', hex: '#FFFFFF' },
    { name: 'Gray', hex: '#6B7280' },
    { name: 'Brown', hex: '#A1633D' },
    { name: 'Navy', hex: '#1E3A5F' },
];

export default function ColorDrawer({ isOpen, onClose, productId, color }) {
    const queryClient = useQueryClient();
    const isEditing = !!color;

    const [formData, setFormData] = useState({
        name: '',
        hexCode: '#3B82F6',
    });
    const [errors, setErrors] = useState({});

    // Reset form when drawer opens/closes or color changes
    useEffect(() => {
        if (isOpen) {
            if (color) {
                setFormData({
                    name: color.name || '',
                    hexCode: color.hexCode || '#3B82F6',
                });
            } else {
                setFormData({ name: '', hexCode: '#3B82F6' });
            }
            setErrors({});
        }
    }, [isOpen, color]);

    // Create mutation (creates barcode automatically)
    const createMutation = useMutation({
        mutationFn: (data) => colorApi.create(productId, data),
        onSuccess: (response) => {
            toast.success('Color created with barcode');
            queryClient.invalidateQueries({ queryKey: ['product', productId] });
            onClose();
        },
        onError: (err) => {
            if (err.errors) {
                setErrors(err.errors);
            } else {
                toast.error(err.message || 'Failed to create color');
            }
        },
    });

    // Update mutation
    const updateMutation = useMutation({
        mutationFn: (data) => colorApi.update(color._id, data),
        onSuccess: () => {
            toast.success('Color updated');
            queryClient.invalidateQueries({ queryKey: ['product', productId] });
            onClose();
        },
        onError: (err) => {
            if (err.errors) {
                setErrors(err.errors);
            } else {
                toast.error(err.message || 'Failed to update color');
            }
        },
    });

    const isPending = createMutation.isPending || updateMutation.isPending;

    const validate = () => {
        const newErrors = {};
        if (!formData.name.trim()) {
            newErrors.name = 'Color name is required';
        }
        if (!formData.hexCode.match(/^#[0-9A-Fa-f]{6}$/)) {
            newErrors.hexCode = 'Valid hex color is required';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!validate()) return;

        const data = {
            name: formData.name.trim(),
            hexCode: formData.hexCode,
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

    const handlePresetClick = (preset) => {
        setFormData({
            name: preset.name,
            hexCode: preset.hex,
        });
        setErrors({});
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
            <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl z-50 transform transition-transform">
                <div className="flex flex-col h-full">
                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b">
                        <h2 className="text-lg font-semibold text-gray-900">
                            {isEditing ? 'Edit Color' : 'Add Color'}
                        </h2>
                        <button
                            onClick={onClose}
                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
                        <div className="flex-1 p-6 space-y-6 overflow-y-auto">
                            {/* Color Preview */}
                            <div className="flex items-center gap-4">
                                <div
                                    className="h-16 w-16 rounded-xl border-2 border-gray-200 shadow-sm"
                                    style={{ backgroundColor: formData.hexCode }}
                                />
                                <div className="flex-1">
                                    <Input
                                        label="Color Name"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        error={errors.name}
                                        placeholder="e.g., Royal Blue"
                                        required
                                    />
                                </div>
                            </div>

                            {/* Hex Input */}
                            <div className="flex items-end gap-3">
                                <div className="flex-1">
                                    <Input
                                        label="Hex Code"
                                        name="hexCode"
                                        value={formData.hexCode}
                                        onChange={handleChange}
                                        error={errors.hexCode}
                                        placeholder="#3B82F6"
                                        required
                                    />
                                </div>
                                <input
                                    type="color"
                                    value={formData.hexCode}
                                    onChange={(e) => handleChange({ target: { name: 'hexCode', value: e.target.value } })}
                                    className="h-10 w-14 rounded-lg border border-gray-300 cursor-pointer"
                                />
                            </div>

                            {/* Color Presets */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Quick Presets
                                </label>
                                <div className="grid grid-cols-6 gap-2">
                                    {COLOR_PRESETS.map((preset) => (
                                        <button
                                            key={preset.name}
                                            type="button"
                                            onClick={() => handlePresetClick(preset)}
                                            className="group relative"
                                            title={preset.name}
                                        >
                                            <div
                                                className={`h-8 w-8 rounded-lg border-2 transition-all ${formData.hexCode === preset.hex
                                                    ? 'border-blue-500 ring-2 ring-blue-200'
                                                    : 'border-gray-200 hover:border-gray-400'
                                                    }`}
                                                style={{ backgroundColor: preset.hex }}
                                            />
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Info for new colors */}
                            {!isEditing && (
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <p className="text-sm text-blue-700">
                                        <strong>Note:</strong> A unique barcode will be automatically generated for this color.
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="px-6 py-4 border-t bg-gray-50 flex justify-end gap-3">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onClose}
                                disabled={isPending}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" loading={isPending}>
                                {isEditing ? 'Update' : 'Create with Barcode'}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
}
