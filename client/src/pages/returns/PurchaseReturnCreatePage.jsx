/**
 * PurchaseReturnCreatePage
 * Create a purchase return from an original purchase bill.
 */

import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { getPurchases, getPurchaseById, getReturnableItems } from '@/api/purchase.api';
import { createPurchaseReturn } from '@/api/purchaseReturn.api';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import toast from 'react-hot-toast';
import {
    ArrowLeft,
    RotateCcw,
    Search,
    FileText,
    Package,
    CheckSquare,
    Square,
    Loader2,
    AlertCircle,
    Boxes
} from 'lucide-react';

const PurchaseReturnCreatePage = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const preselectedPurchaseId = searchParams.get('purchaseId');

    // State
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedPurchaseId, setSelectedPurchaseId] = useState(preselectedPurchaseId || '');
    const [returnItems, setReturnItems] = useState([]);
    const [updateStock, setUpdateStock] = useState(true);
    const [remarks, setRemarks] = useState('');
    const [showConfirm, setShowConfirm] = useState(false);

    // Fetch recent purchases
    const { data: purchasesData, isLoading: purchasesLoading } = useQuery({
        queryKey: ['recent-purchases'],
        queryFn: () => getPurchases({ limit: 20, status: 'ACTIVE' }),
        staleTime: 30 * 1000
    });
    const purchases = purchasesData?.data || [];

    // Fetch selected purchase details
    const { data: purchaseData, isLoading: purchaseLoading } = useQuery({
        queryKey: ['purchase-details', selectedPurchaseId],
        queryFn: () => getPurchaseById(selectedPurchaseId),
        enabled: !!selectedPurchaseId,
        staleTime: 30 * 1000
    });
    const purchase = purchaseData?.data?.purchaseBill;

    // Fetch returnable items
    const { data: returnableData, isLoading: returnableLoading, error: returnableError } = useQuery({
        queryKey: ['purchase-returnable-items', selectedPurchaseId],
        queryFn: () => getReturnableItems(selectedPurchaseId),
        enabled: !!selectedPurchaseId,
        staleTime: 30 * 1000
    });
    const returnableItems = returnableData?.data || [];

    // Initialize return items when returnable items load
    useEffect(() => {
        if (returnableItems.length > 0) {
            setReturnItems(returnableItems.map(item => ({
                barcodeId: item.barcodeId,
                itemName: item.itemName,
                colorName: item.colorName,
                originalQty: item.originalQty,
                returnedQty: item.returnedQty || 0,
                remainingQty: item.remainingQty,
                originalCost: item.unitCost,
                returnQty: 0,
                returnPrice: item.unitCost,
                selected: false
            })));
        }
    }, [returnableItems]);

    // Toggle item selection
    const toggleItemSelection = (index) => {
        setReturnItems(prev => prev.map((item, idx) =>
            idx === index
                ? { ...item, selected: !item.selected, returnQty: !item.selected ? 1 : 0 }
                : item
        ));
    };

    // Update return quantity
    const updateReturnQty = (index, qty) => {
        const maxQty = returnItems[index].remainingQty;
        const newQty = Math.min(Math.max(0, parseInt(qty) || 0), maxQty);
        setReturnItems(prev => prev.map((item, idx) =>
            idx === index
                ? { ...item, returnQty: newQty, selected: newQty > 0 }
                : item
        ));
    };

    // Update return price
    const updateReturnPrice = (index, price) => {
        setReturnItems(prev => prev.map((item, idx) =>
            idx === index
                ? { ...item, returnPrice: parseFloat(price) || 0 }
                : item
        ));
    };

    // Calculate total
    const selectedItems = returnItems.filter(item => item.selected && item.returnQty > 0);
    const totalReturnAmount = selectedItems.reduce((sum, item) => sum + (item.returnQty * item.returnPrice), 0);

    // Create return mutation
    const createMutation = useMutation({
        mutationFn: createPurchaseReturn,
        onSuccess: (response) => {
            toast.success(response.message || 'Purchase return created successfully');
            if (response.data?.purchaseReturn?._id) {
                navigate(`/returns/purchase/${response.data.purchaseReturn._id}`);
            } else {
                navigate('/returns?tab=purchase');
            }
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to create return');
            setShowConfirm(false);
        }
    });

    // Handle submit
    const handleSubmit = () => {
        if (selectedItems.length === 0) {
            toast.error('Select at least one item to return');
            return;
        }

        setShowConfirm(true);
    };

    // Confirm submit
    const confirmSubmit = () => {
        const payload = {
            originalPurchaseId: selectedPurchaseId,
            updateStock,
            items: selectedItems.map(item => ({
                barcodeId: item.barcodeId,
                returnQty: item.returnQty,
                returnPrice: item.returnPrice
            })),
            remarks: remarks.trim() || undefined
        };

        createMutation.mutate(payload);
    };

    // Format currency
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0
        }).format(amount || 0);
    };

    // Filter purchases
    const filteredPurchases = purchases.filter(p =>
        !searchQuery ||
        p.purchaseNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.supplierName?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div>
            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
                <button
                    onClick={() => navigate('/returns?tab=purchase')}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <RotateCcw className="w-6 h-6" />
                        New Purchase Return
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                        Return items to supplier
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Purchase Selection */}
                {!selectedPurchaseId ? (
                    <div className="lg:col-span-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-6">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                            Select Original Purchase
                        </h2>

                        {/* Search */}
                        <div className="relative mb-4">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search by purchase # or supplier..."
                                className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                            />
                        </div>

                        {purchasesLoading ? (
                            <TableSkeleton rows={5} />
                        ) : filteredPurchases.length === 0 ? (
                            <EmptyState
                                icon={FileText}
                                title="No Purchases Found"
                                message="No active purchases available for return."
                            />
                        ) : (
                            <div className="space-y-2">
                                {filteredPurchases.map(p => (
                                    <button
                                        key={p._id}
                                        onClick={() => setSelectedPurchaseId(p._id)}
                                        className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-left"
                                    >
                                        <div>
                                            <span className="font-medium text-green-600 dark:text-green-400">
                                                {p.purchaseNumber}
                                            </span>
                                            <span className="text-gray-500 mx-2">•</span>
                                            <span className="text-gray-600 dark:text-gray-400">
                                                {p.supplierId?.supplierName || p.supplierName || 'Unknown Supplier'}
                                            </span>
                                        </div>
                                        <span className="font-semibold text-gray-900 dark:text-white">
                                            {formatCurrency(p.grandTotal)}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    <>
                        {/* Selected Purchase Info */}
                        <div className="lg:col-span-2 space-y-6">
                            {/* Purchase Summary */}
                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                                <div className="flex items-center justify-between mb-2">
                                    <h3 className="font-medium text-gray-900 dark:text-white">Original Purchase</h3>
                                    <button
                                        onClick={() => { setSelectedPurchaseId(''); setReturnItems([]); }}
                                        className="text-sm text-green-600 hover:underline"
                                    >
                                        Change
                                    </button>
                                </div>
                                {purchaseLoading ? (
                                    <div className="animate-pulse h-12 bg-gray-200 dark:bg-gray-700 rounded" />
                                ) : purchase ? (
                                    <div className="flex items-center gap-4">
                                        <FileText className="w-10 h-10 text-green-500" />
                                        <div>
                                            <p className="font-semibold text-gray-900 dark:text-white">
                                                {purchase.purchaseNumber}
                                            </p>
                                            <p className="text-sm text-gray-500">
                                                {purchase.supplierId?.supplierName || purchase.supplierName || 'Unknown'} • {formatCurrency(purchase.grandTotal)}
                                            </p>
                                        </div>
                                    </div>
                                ) : null}
                            </div>

                            {/* Returnable Items */}
                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 overflow-hidden">
                                <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                                    <h3 className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
                                        <Package className="w-5 h-5" />
                                        Returnable Items
                                    </h3>
                                </div>

                                {returnableLoading ? (
                                    <div className="p-4">
                                        <TableSkeleton rows={4} />
                                    </div>
                                ) : returnableError ? (
                                    <div className="p-8 text-center">
                                        <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
                                        <p className="text-red-600">Failed to load returnable items</p>
                                    </div>
                                ) : returnItems.length === 0 ? (
                                    <div className="p-8">
                                        <EmptyState
                                            icon={Boxes}
                                            title="No Items to Return"
                                            message="All items from this purchase have been returned."
                                        />
                                    </div>
                                ) : (
                                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                                        {returnItems.map((item, index) => (
                                            <div
                                                key={item.barcodeId}
                                                className={`p-4 ${item.selected ? 'bg-green-50 dark:bg-green-900/20' : ''}`}
                                            >
                                                <div className="flex items-start gap-3">
                                                    {/* Checkbox */}
                                                    <button
                                                        onClick={() => toggleItemSelection(index)}
                                                        className="mt-1"
                                                    >
                                                        {item.selected ? (
                                                            <CheckSquare className="w-5 h-5 text-green-600" />
                                                        ) : (
                                                            <Square className="w-5 h-5 text-gray-400" />
                                                        )}
                                                    </button>

                                                    {/* Item Info */}
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-medium text-gray-900 dark:text-white">
                                                            {item.itemName}
                                                        </p>
                                                        <p className="text-sm text-gray-500">
                                                            {item.colorName}
                                                        </p>
                                                        <p className="text-xs text-gray-400 mt-1">
                                                            Orig: {item.originalQty} • Returned: {item.returnedQty} • Remaining: {item.remainingQty}
                                                        </p>
                                                    </div>

                                                    {/* Return Qty */}
                                                    <div className="w-24">
                                                        <label className="text-xs text-gray-500 block mb-1">Return Qty</label>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max={item.remainingQty}
                                                            value={item.returnQty}
                                                            onChange={(e) => updateReturnQty(index, e.target.value)}
                                                            disabled={item.remainingQty === 0}
                                                            className="w-full text-center py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm disabled:opacity-50"
                                                        />
                                                    </div>

                                                    {/* Return Price */}
                                                    <div className="w-24">
                                                        <label className="text-xs text-gray-500 block mb-1">Price</label>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            step="0.01"
                                                            value={item.returnPrice}
                                                            onChange={(e) => updateReturnPrice(index, e.target.value)}
                                                            className="w-full text-center py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm"
                                                        />
                                                    </div>

                                                    {/* Line Total */}
                                                    <div className="w-24 text-right">
                                                        <label className="text-xs text-gray-500 block mb-1">Total</label>
                                                        <p className="py-2 font-semibold text-gray-900 dark:text-white">
                                                            {formatCurrency(item.returnQty * item.returnPrice)}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Right Panel - Summary */}
                        <div className="space-y-4">
                            {/* Update Stock Toggle */}
                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                                <label className="flex items-center justify-between cursor-pointer">
                                    <div>
                                        <span className="font-medium text-gray-900 dark:text-white">Update Stock</span>
                                        <p className="text-sm text-gray-500">Remove returned items from inventory</p>
                                    </div>
                                    <button
                                        onClick={() => setUpdateStock(!updateStock)}
                                        className={`relative w-12 h-6 rounded-full transition-colors ${updateStock ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-600'
                                            }`}
                                    >
                                        <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${updateStock ? 'left-7' : 'left-1'
                                            }`} />
                                    </button>
                                </label>
                            </div>

                            {/* Remarks */}
                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-2">
                                    Remarks
                                </label>
                                <textarea
                                    value={remarks}
                                    onChange={(e) => setRemarks(e.target.value)}
                                    rows={3}
                                    placeholder="Reason for return..."
                                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 resize-none"
                                />
                            </div>

                            {/* Summary */}
                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                                <h3 className="font-medium text-gray-900 dark:text-white mb-3">Return Summary</h3>
                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">Items Selected</span>
                                        <span className="text-gray-900 dark:text-white">{selectedItems.length}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">Total Quantity</span>
                                        <span className="text-gray-900 dark:text-white">
                                            {selectedItems.reduce((sum, item) => sum + item.returnQty, 0)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
                                        <span className="font-medium text-gray-900 dark:text-white">Return Amount</span>
                                        <span className="font-semibold text-lg text-gray-900 dark:text-white">
                                            {formatCurrency(totalReturnAmount)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Submit */}
                            <button
                                onClick={handleSubmit}
                                disabled={selectedItems.length === 0 || createMutation.isPending}
                                className="w-full py-3 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 disabled:bg-green-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                            >
                                {createMutation.isPending ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <RotateCcw className="w-5 h-5" />
                                        Create Return
                                    </>
                                )}
                            </button>

                            {/* Cancel */}
                            <button
                                onClick={() => navigate('/returns?tab=purchase')}
                                className="w-full py-2 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </>
                )}
            </div>

            {/* Confirmation Modal */}
            {showConfirm && (
                <>
                    <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setShowConfirm(false)} />
                    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full shadow-xl">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Confirm Return</h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-2">
                                You are about to create a return for <strong>{selectedItems.length}</strong> item(s)
                                totaling <strong>{formatCurrency(totalReturnAmount)}</strong>.
                            </p>
                            <p className="text-sm text-gray-500 mb-6">
                                Stock will {updateStock ? 'be updated' : 'NOT be updated'}.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowConfirm(false)}
                                    className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmSubmit}
                                    disabled={createMutation.isPending}
                                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:bg-green-400"
                                >
                                    {createMutation.isPending ? 'Processing...' : 'Confirm'}
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default PurchaseReturnCreatePage;
