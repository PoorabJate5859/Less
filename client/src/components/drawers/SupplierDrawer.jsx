/**
 * SupplierDrawer - Create/Edit Supplier
 */

import { useState, useEffect, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { createSupplier, updateSupplier } from '@/api/supplier.api';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';

export default function SupplierDrawer({ isOpen, onClose, supplier }) {
    const queryClient = useQueryClient();
    const isEditing = !!supplier;
    const drawerRef = useRef(null);

    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        email: '',
        address: '',
        gstNumber: '',
        notes: '',
    });
    const [errors, setErrors] = useState({});

    // Create mutation
    const createMutation = useMutation({
        mutationFn: (data) => createSupplier(data),
        onSuccess: () => {
            toast.success('Supplier created successfully');
            queryClient.invalidateQueries({ queryKey: ['suppliers'] });
            onClose();
        },
        onError: (err) => {
            if (err.errors) {
                setErrors(err.errors);
            } else {
                toast.error(err.message || 'Failed to create supplier');
            }
        },
    });

    // Update mutation
    const updateMutation = useMutation({
        mutationFn: (data) => updateSupplier(supplier._id, data),
        onSuccess: () => {
            toast.success('Supplier updated successfully');
            queryClient.invalidateQueries({ queryKey: ['suppliers'] });
            onClose();
        },
        onError: (err) => {
            if (err.errors) {
                setErrors(err.errors);
            } else {
                toast.error(err.message || 'Failed to update supplier');
            }
        },
    });

    const isPending = createMutation.isPending || updateMutation.isPending;

    // Reset form when drawer opens/closes or supplier changes
    useEffect(() => {
        if (isOpen) {
            if (supplier) {
                setFormData({
                    name: supplier.name || '',
                    phone: supplier.phone || '',
                    email: supplier.email || '',
                    address: supplier.address || '',
                    gstNumber: supplier.gstNumber || '',
                    notes: supplier.notes || '',
                });
            } else {
                setFormData({ name: '', phone: '', email: '', address: '', gstNumber: '', notes: '' });
            }
            setErrors({});
        }
    }, [isOpen, supplier]);

    // ESC key handler
    useEffect(() => {
        if (!isOpen) return;

        document.body.style.overflow = 'hidden';

        // NO ESC close per enforcement rules - only Cancel button closes
        const handleKeyDown = () => {
            // Reserved for future focus trap if needed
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
            newErrors.name = 'Supplier name is required';
        }
        if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors.email = 'Invalid email format';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!validate()) return;

        const data = {
            supplierName: formData.name.trim(),  // Backend expects supplierName, not name
            phone: formData.phone.trim() || undefined,
            email: formData.email.trim() || undefined,
            address: formData.address.trim() || undefined,
            gstNumber: formData.gstNumber.trim() || undefined,
            notes: formData.notes.trim() || undefined,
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
                            {isEditing ? 'Edit Supplier' : 'Add Supplier'}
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
                                label="Supplier Name"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                error={errors.name}
                                placeholder="e.g., ABC Trading Co."
                                required
                            />

                            <Input
                                label="Phone Number"
                                name="phone"
                                type="tel"
                                value={formData.phone}
                                onChange={handleChange}
                                error={errors.phone}
                                placeholder="e.g., 9876543210"
                            />

                            <Input
                                label="Email"
                                name="email"
                                type="email"
                                value={formData.email}
                                onChange={handleChange}
                                error={errors.email}
                                placeholder="e.g., supplier@example.com"
                            />

                            <Input
                                label="GST Number"
                                name="gstNumber"
                                value={formData.gstNumber}
                                onChange={handleChange}
                                error={errors.gstNumber}
                                placeholder="e.g., 22AAAAA0000A1Z5"
                            />

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Address
                                </label>
                                <textarea
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                    placeholder="Full address"
                                    rows={2}
                                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Notes
                                </label>
                                <textarea
                                    name="notes"
                                    value={formData.notes}
                                    onChange={handleChange}
                                    placeholder="Optional notes"
                                    rows={2}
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
