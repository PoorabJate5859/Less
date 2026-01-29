/**
 * ExpenseDrawer
 * Create/Edit expense drawer.
 * 
 * CRITICAL: No stock, no barcode. Financial only.
 */

import { useState, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createExpense, updateExpense } from '@/api/expense.api';
import { getWarehouseSummary } from '@/api/warehouse.api';
import toast from 'react-hot-toast';
import {
    X,
    Receipt,
    Loader2,
    DollarSign,
    Calendar,
    CreditCard,
    Building,
    FileText,
    User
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

const PAYMENT_METHODS = [
    { value: 'CASH', label: 'Cash' },
    { value: 'BANK', label: 'Bank Transfer' },
    { value: 'UPI', label: 'UPI' },
    { value: 'CARD', label: 'Card' }
];

const ExpenseDrawer = ({ isOpen, onClose, expense = null }) => {
    const isEdit = !!expense;

    // Form state
    const [formData, setFormData] = useState({
        expenseCategory: '',
        description: '',
        amount: '',
        expenseDate: new Date().toISOString().split('T')[0],
        paymentMethod: 'CASH',
        vendorName: '',
        receiptNumber: '',
        warehouseId: '',
        notes: ''
    });
    const [errors, setErrors] = useState({});

    // Fetch warehouses
    const { data: warehouseData } = useQuery({
        queryKey: ['warehouse-summary'],
        queryFn: getWarehouseSummary,
        staleTime: 5 * 60 * 1000
    });
    const warehouses = warehouseData?.data || [];

    // Initialize form on open
    useEffect(() => {
        if (isOpen) {
            if (expense) {
                setFormData({
                    expenseCategory: expense.expenseCategory || '',
                    description: expense.description || '',
                    amount: expense.amount?.toString() || '',
                    expenseDate: expense.expenseDate ? new Date(expense.expenseDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
                    paymentMethod: expense.paymentMethod || 'CASH',
                    vendorName: expense.vendorName || '',
                    receiptNumber: expense.receiptNumber || '',
                    warehouseId: expense.warehouseId?._id || expense.warehouseId || '',
                    notes: expense.notes || ''
                });
            } else {
                setFormData({
                    expenseCategory: '',
                    description: '',
                    amount: '',
                    expenseDate: new Date().toISOString().split('T')[0],
                    paymentMethod: 'CASH',
                    vendorName: '',
                    receiptNumber: '',
                    warehouseId: '',
                    notes: ''
                });
            }
            setErrors({});
        }
    }, [isOpen, expense]);

    // Create mutation
    const createMutation = useMutation({
        mutationFn: createExpense,
        onSuccess: () => {
            toast.success('Expense created successfully');
            onClose(true);
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to create expense');
        }
    });

    // Update mutation
    const updateMutation = useMutation({
        mutationFn: ({ id, data }) => updateExpense(id, data),
        onSuccess: () => {
            toast.success('Expense updated successfully');
            onClose(true);
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to update expense');
        }
    });

    const isPending = createMutation.isPending || updateMutation.isPending;

    // Validate form
    const validate = () => {
        const newErrors = {};

        if (!formData.expenseCategory.trim()) {
            newErrors.expenseCategory = 'Category is required';
        }
        if (!formData.description.trim()) {
            newErrors.description = 'Description is required';
        }
        if (!formData.amount || parseFloat(formData.amount) <= 0) {
            newErrors.amount = 'Amount must be positive';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Handle submit
    const handleSubmit = (e) => {
        e.preventDefault();

        if (!validate()) return;

        const payload = {
            expenseCategory: formData.expenseCategory.trim(),
            description: formData.description.trim(),
            amount: parseFloat(formData.amount),
            expenseDate: formData.expenseDate || undefined,
            paymentMethod: formData.paymentMethod || undefined,
            vendorName: formData.vendorName.trim() || undefined,
            receiptNumber: formData.receiptNumber.trim() || undefined,
            warehouseId: formData.warehouseId || undefined,
            notes: formData.notes.trim() || undefined
        };

        if (isEdit) {
            updateMutation.mutate({ id: expense._id, data: payload });
        } else {
            createMutation.mutate(payload);
        }
    };

    // Handle input change
    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: null }));
        }
    };

    if (!isOpen) return null;

    return (
        <>
            {/* Overlay - NO outside click close per enforcement rules */}
            <div
                className="fixed inset-0 bg-black/50 z-40 transition-opacity"
                aria-hidden="true"
            />

            {/* Drawer */}
            <div className="fixed inset-y-0 right-0 w-full max-w-md bg-white dark:bg-gray-800 z-50 shadow-xl transform transition-transform">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                        <Receipt className="w-5 h-5 text-purple-600" />
                        {isEdit ? 'Edit Expense' : 'New Expense'}
                    </h2>
                    <button
                        onClick={() => onClose(false)}
                        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto max-h-[calc(100vh-140px)]">
                    {/* Category */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Category *
                        </label>
                        <div className="relative">
                            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <select
                                value={formData.expenseCategory}
                                onChange={(e) => handleChange('expenseCategory', e.target.value)}
                                className={`w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border rounded-lg text-gray-900 dark:text-white ${errors.expenseCategory ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                                    }`}
                            >
                                <option value="">Select Category</option>
                                {EXPENSE_CATEGORIES.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>
                        {errors.expenseCategory && (
                            <p className="text-red-500 text-xs mt-1">{errors.expenseCategory}</p>
                        )}
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Description *
                        </label>
                        <div className="relative">
                            <FileText className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                            <textarea
                                value={formData.description}
                                onChange={(e) => handleChange('description', e.target.value)}
                                rows={2}
                                maxLength={500}
                                placeholder="Expense description"
                                className={`w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border rounded-lg text-gray-900 dark:text-white placeholder-gray-400 resize-none ${errors.description ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                                    }`}
                            />
                        </div>
                        {errors.description && (
                            <p className="text-red-500 text-xs mt-1">{errors.description}</p>
                        )}
                    </div>

                    {/* Amount */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Amount *
                        </label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">₹</span>
                            <input
                                type="number"
                                value={formData.amount}
                                onChange={(e) => handleChange('amount', e.target.value)}
                                min="0.01"
                                step="0.01"
                                placeholder="0.00"
                                className={`w-full pl-8 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border rounded-lg text-gray-900 dark:text-white placeholder-gray-400 ${errors.amount ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                                    }`}
                            />
                        </div>
                        {errors.amount && (
                            <p className="text-red-500 text-xs mt-1">{errors.amount}</p>
                        )}
                    </div>

                    {/* Date */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Date
                        </label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="date"
                                value={formData.expenseDate}
                                onChange={(e) => handleChange('expenseDate', e.target.value)}
                                className="w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                            />
                        </div>
                    </div>

                    {/* Payment Method */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Payment Method
                        </label>
                        <div className="relative">
                            <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <select
                                value={formData.paymentMethod}
                                onChange={(e) => handleChange('paymentMethod', e.target.value)}
                                className="w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                            >
                                {PAYMENT_METHODS.map(pm => (
                                    <option key={pm.value} value={pm.value}>{pm.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Vendor */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Vendor Name
                        </label>
                        <div className="relative">
                            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                value={formData.vendorName}
                                onChange={(e) => handleChange('vendorName', e.target.value)}
                                maxLength={200}
                                placeholder="Optional"
                                className="w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400"
                            />
                        </div>
                    </div>

                    {/* Receipt Number */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Receipt Number
                        </label>
                        <div className="relative">
                            <Receipt className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                value={formData.receiptNumber}
                                onChange={(e) => handleChange('receiptNumber', e.target.value)}
                                maxLength={100}
                                placeholder="Optional"
                                className="w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400"
                            />
                        </div>
                    </div>

                    {/* Warehouse */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Warehouse
                        </label>
                        <div className="relative">
                            <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <select
                                value={formData.warehouseId}
                                onChange={(e) => handleChange('warehouseId', e.target.value)}
                                className="w-full pl-10 pr-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                            >
                                <option value="">No specific warehouse</option>
                                {warehouses.map(w => (
                                    <option key={w.warehouseId} value={w.warehouseId}>{w.warehouseName}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Notes */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Notes
                        </label>
                        <textarea
                            value={formData.notes}
                            onChange={(e) => handleChange('notes', e.target.value)}
                            rows={2}
                            maxLength={500}
                            placeholder="Additional notes..."
                            className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 resize-none"
                        />
                    </div>
                </form>

                {/* Footer */}
                <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={() => onClose(false)}
                            className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSubmit}
                            disabled={isPending}
                            className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 disabled:bg-purple-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                        >
                            {isPending ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    {isEdit ? 'Updating...' : 'Creating...'}
                                </>
                            ) : (
                                <>{isEdit ? 'Update Expense' : 'Create Expense'}</>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
};

export default ExpenseDrawer;
