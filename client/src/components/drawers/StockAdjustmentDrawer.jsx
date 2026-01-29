/**
 * StockAdjustmentDrawer
 * Admin-only drawer for manual stock adjustments.
 * 
 * RULES:
 * - Reason is REQUIRED (min 5 chars)
 * - BarcodeValue is NEVER shown
 * - Creates ledger entry via API
 */

import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Package, ArrowUp, ArrowDown, AlertCircle } from 'lucide-react';
import { adjustStock } from '@/api/stock.api';
import toast from 'react-hot-toast';

const StockAdjustmentDrawer = ({ isOpen, onClose, item, warehouseId, onSuccess }) => {
    const queryClient = useQueryClient();

    const [newQuantity, setNewQuantity] = useState('');
    const [reason, setReason] = useState('');
    const [errors, setErrors] = useState({});

    // Reset form when item changes
    useEffect(() => {
        if (item) {
            setNewQuantity(item.currentStock?.toString() || '0');
            setReason('');
            setErrors({});
        }
    }, [item]);

    // Calculate difference
    const currentStock = item?.currentStock ?? 0;
    const newQty = parseInt(newQuantity) || 0;
    const difference = newQty - currentStock;

    // Validation
    const validate = () => {
        const newErrors = {};

        if (newQuantity === '' || isNaN(parseInt(newQuantity))) {
            newErrors.newQuantity = 'Valid quantity is required';
        } else if (parseInt(newQuantity) < 0) {
            newErrors.newQuantity = 'Quantity cannot be negative';
        }

        if (!reason.trim()) {
            newErrors.reason = 'Reason is required';
        } else if (reason.trim().length < 5) {
            newErrors.reason = 'Reason must be at least 5 characters';
        }

        if (difference === 0) {
            newErrors.newQuantity = 'New quantity must be different from current stock';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Mutation
    const mutation = useMutation({
        mutationFn: adjustStock,
        onSuccess: (response) => {
            toast.success(response.message || 'Stock adjusted successfully');
            queryClient.invalidateQueries(['current-stock']);
            queryClient.invalidateQueries(['warehouse-summary']);
            onSuccess?.();
        },
        onError: (error) => {
            const message = error.response?.data?.message || error.message || 'Failed to adjust stock';
            toast.error(message);
        }
    });

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!validate()) return;
        if (!item?.barcodeId || !warehouseId) {
            toast.error('Missing required data for adjustment');
            return;
        }

        mutation.mutate({
            barcodeId: item.barcodeId,
            warehouseId: warehouseId,
            newQuantity: parseInt(newQuantity),
            reason: reason.trim()
        });
    };

    if (!isOpen) return null;

    return (
        <>
            {/* Overlay - NO outside click close per enforcement rules */}
            <div
                className="fixed inset-0 bg-black/50 z-40 animate-overlayFadeIn"
                aria-hidden="true"
            />

            {/* Drawer */}
            <div className="fixed inset-y-0 right-0 w-full max-w-md bg-white dark:bg-gray-800 shadow-xl z-50 animate-slideIn">
                <div className="flex flex-col h-full">
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                            Adjust Stock
                        </h2>
                        <button
                            onClick={onClose}
                            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Content */}
                    <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6">
                        {/* Item Info */}
                        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-6">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center">
                                    <Package className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                </div>
                                <div>
                                    <p className="font-medium text-gray-900 dark:text-white">
                                        {item?.itemName || 'Unknown Product'}
                                    </p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        {item?.colorName || 'Unknown Color'}
                                        {item?.itemCode && ` • ${item.itemCode}`}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-600 dark:text-gray-400">Current Stock:</span>
                                <span className="font-semibold text-gray-900 dark:text-white">
                                    {currentStock} units
                                </span>
                            </div>
                        </div>

                        {/* New Quantity */}
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                New Quantity *
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={newQuantity}
                                onChange={(e) => setNewQuantity(e.target.value)}
                                className={`w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent ${errors.newQuantity
                                    ? 'border-red-500'
                                    : 'border-gray-300 dark:border-gray-600'
                                    }`}
                                placeholder="Enter new quantity"
                            />
                            {errors.newQuantity && (
                                <p className="mt-1 text-sm text-red-500 dark:text-red-400 flex items-center gap-1">
                                    <AlertCircle className="w-4 h-4" />
                                    {errors.newQuantity}
                                </p>
                            )}
                        </div>

                        {/* Difference Preview */}
                        {difference !== 0 && (
                            <div className={`flex items-center gap-2 p-3 rounded-lg mb-4 ${difference > 0
                                ? 'bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400'
                                : 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400'
                                }`}>
                                {difference > 0 ? (
                                    <ArrowUp className="w-5 h-5" />
                                ) : (
                                    <ArrowDown className="w-5 h-5" />
                                )}
                                <span className="font-medium">
                                    {difference > 0 ? '+' : ''}{difference} units
                                </span>
                                <span className="text-sm opacity-75">
                                    ({currentStock} → {newQty})
                                </span>
                            </div>
                        )}

                        {/* Reason */}
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Reason for Adjustment *
                            </label>
                            <textarea
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                rows={3}
                                className={`w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none ${errors.reason
                                    ? 'border-red-500'
                                    : 'border-gray-300 dark:border-gray-600'
                                    }`}
                                placeholder="Explain why you're adjusting the stock (min 5 characters)"
                            />
                            {errors.reason && (
                                <p className="mt-1 text-sm text-red-500 dark:text-red-400 flex items-center gap-1">
                                    <AlertCircle className="w-4 h-4" />
                                    {errors.reason}
                                </p>
                            )}
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                {reason.length}/500 characters
                            </p>
                        </div>

                        {/* Warning */}
                        <div className="bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-200 dark:border-yellow-500/30 rounded-lg p-3 mb-4">
                            <p className="text-sm text-yellow-700 dark:text-yellow-400">
                                <strong>Note:</strong> This action will create an audit log entry and cannot be undone.
                            </p>
                        </div>
                    </form>

                    {/* Footer */}
                    <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            onClick={handleSubmit}
                            disabled={mutation.isPending || difference === 0}
                            className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                        >
                            {mutation.isPending ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                'Confirm Adjustment'
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
};

export default StockAdjustmentDrawer;
