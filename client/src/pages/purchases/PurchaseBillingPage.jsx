/**
 * PurchaseBillingPage
 * Barcode-based purchase entry interface.
 * 
 * CRITICAL RULES:
 * - Barcode scan for item entry
 * - BarcodeValue NEVER displayed
 * - Stock IN handled by backend
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { barcodeApi } from '@/api/barcode.api';
import { createPurchase } from '@/api/purchase.api';
import { getWarehouseSummary } from '@/api/warehouse.api';
import { getSuppliers } from '@/api/supplier.api';
import toast from 'react-hot-toast';
import {
    ScanLine,
    Trash2,
    Minus,
    Plus,
    ShoppingBag,
    Truck,
    CreditCard,
    FileText,
    Loader2,
    AlertCircle,
    Warehouse,
    Receipt
} from 'lucide-react';

const PurchaseBillingPage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const barcodeInputRef = useRef(null);

    // State
    const [barcodeInput, setBarcodeInput] = useState('');
    const [cart, setCart] = useState([]);
    const [selectedWarehouse, setSelectedWarehouse] = useState('');
    const [supplierType, setSupplierType] = useState('registered'); // 'registered' or 'manual'
    const [selectedSupplierId, setSelectedSupplierId] = useState('');
    const [manualSupplierName, setManualSupplierName] = useState('');
    const [supplierInvoiceNumber, setSupplierInvoiceNumber] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('CASH');
    const [paymentStatus, setPaymentStatus] = useState('PENDING');
    const [notes, setNotes] = useState('');
    const [isScanning, setIsScanning] = useState(false);
    const [scanError, setScanError] = useState('');

    // Fetch warehouses
    const { data: warehouseData } = useQuery({
        queryKey: ['warehouse-summary'],
        queryFn: getWarehouseSummary,
        staleTime: 5 * 60 * 1000
    });
    const warehouses = warehouseData?.data || [];

    // Fetch suppliers
    const { data: supplierData } = useQuery({
        queryKey: ['suppliers-list'],
        queryFn: () => getSuppliers({ limit: 100 }),
        staleTime: 5 * 60 * 1000
    });
    const suppliers = supplierData?.data || [];

    // Set default warehouse
    useEffect(() => {
        if (warehouses.length > 0 && !selectedWarehouse) {
            setSelectedWarehouse(user?.warehouseId || warehouses[0].warehouseId);
        }
    }, [warehouses, selectedWarehouse, user]);

    // Auto-focus barcode input
    useEffect(() => {
        barcodeInputRef.current?.focus();
    }, [cart]);

    // Calculate totals (using unitCost for purchases)
    const subtotal = cart.reduce((sum, item) => sum + (item.unitCost * item.quantity), 0);
    const grandTotal = subtotal;

    // Handle barcode scan
    const handleBarcodeScan = useCallback(async (value) => {
        if (!value.trim() || isScanning) return;

        setIsScanning(true);
        setScanError('');

        try {
            const response = await barcodeApi.scan(value.trim());

            if (!response.success) {
                throw new Error(response.message || 'Barcode not found');
            }

            const scannedItem = response.data;

            // Check if item already in cart
            const existingIndex = cart.findIndex(item => item.barcodeId === scannedItem.barcodeId);

            if (existingIndex >= 0) {
                // Increment quantity
                setCart(prev => prev.map((item, idx) =>
                    idx === existingIndex
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                ));
                toast.success(`${scannedItem.itemName} - ${scannedItem.colorName}: Qty +1`);
            } else {
                // Add new item (use basePrice as default cost, can be edited)
                setCart(prev => [...prev, {
                    barcodeId: scannedItem.barcodeId,
                    colorId: scannedItem.colorId,
                    colorName: scannedItem.colorName,
                    itemId: scannedItem.itemId,
                    itemCode: scannedItem.itemCode,
                    itemName: scannedItem.itemName,
                    unitCost: scannedItem.basePrice || 0, // Purchase cost
                    quantity: 1
                }]);
                toast.success(`Added: ${scannedItem.itemName} - ${scannedItem.colorName}`);
            }

            setBarcodeInput('');
        } catch (error) {
            const message = error.response?.data?.message || error.message || 'Failed to scan barcode';
            setScanError(message);
            toast.error(message);
        } finally {
            setIsScanning(false);
            barcodeInputRef.current?.focus();
        }
    }, [cart, isScanning]);

    // Handle barcode input submit
    const handleBarcodeKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleBarcodeScan(barcodeInput);
        }
    };

    // Update item quantity
    const updateQuantity = (index, newQty) => {
        if (newQty < 1) {
            removeItem(index);
            return;
        }
        setCart(prev => prev.map((item, idx) =>
            idx === index ? { ...item, quantity: newQty } : item
        ));
    };

    // Update item cost
    const updateCost = (index, newCost) => {
        const cost = parseFloat(newCost) || 0;
        setCart(prev => prev.map((item, idx) =>
            idx === index ? { ...item, unitCost: cost } : item
        ));
    };

    // Remove item
    const removeItem = (index) => {
        setCart(prev => prev.filter((_, idx) => idx !== index));
    };

    // Create purchase mutation
    const createMutation = useMutation({
        mutationFn: createPurchase,
        onSuccess: (response) => {
            toast.success(response.message || 'Purchase created successfully');
            if (response.data?.purchaseBill?._id) {
                navigate(`/purchases/${response.data.purchaseBill._id}`);
            } else {
                navigate('/purchases');
            }
        },
        onError: (error) => {
            const message = error.response?.data?.message || error.message || 'Failed to create purchase';
            toast.error(message);
        }
    });

    // Handle submit
    const handleSubmit = () => {
        if (cart.length === 0) {
            toast.error('Add at least one item');
            return;
        }

        if (!selectedWarehouse) {
            toast.error('Please select a warehouse');
            return;
        }

        // Build payload
        const payload = {
            warehouseId: selectedWarehouse,
            items: cart.map(item => ({
                barcodeId: item.barcodeId,
                quantity: item.quantity,
                unitCost: item.unitCost
            })),
            paymentMethod,
            paymentStatus,
            notes: notes.trim() || undefined,
            supplierInvoiceNumber: supplierInvoiceNumber.trim() || undefined
        };

        // Supplier info
        if (supplierType === 'registered' && selectedSupplierId) {
            payload.supplierId = selectedSupplierId;
        } else if (supplierType === 'manual' && manualSupplierName.trim()) {
            payload.supplierName = manualSupplierName.trim();
        }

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

    return (
        <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-8rem)]">
            {/* Left Panel - Cart */}
            <div className="flex-1 flex flex-col bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 overflow-hidden">
                {/* Header */}
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <ShoppingBag className="w-5 h-5" />
                        New Purchase
                    </h1>
                </div>

                {/* Barcode Input */}
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <div className="relative">
                        <ScanLine className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-green-500" />
                        <input
                            ref={barcodeInputRef}
                            type="text"
                            value={barcodeInput}
                            onChange={(e) => setBarcodeInput(e.target.value)}
                            onKeyDown={handleBarcodeKeyDown}
                            placeholder="Scan barcode or enter code..."
                            disabled={isScanning}
                            className="w-full pl-12 pr-4 py-3 bg-green-50 dark:bg-green-900/20 border-2 border-green-300 dark:border-green-600 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 focus:ring-2 focus:ring-green-500 focus:border-green-500 text-lg font-medium"
                            autoComplete="off"
                        />
                        {isScanning && (
                            <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-green-500 animate-spin" />
                        )}
                    </div>
                    {scanError && (
                        <div className="mt-2 flex items-center gap-2 text-red-500 dark:text-red-400 text-sm">
                            <AlertCircle className="w-4 h-4" />
                            {scanError}
                        </div>
                    )}
                </div>

                {/* Cart Items */}
                <div className="flex-1 overflow-y-auto p-4">
                    {cart.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-gray-500">
                            <ScanLine className="w-16 h-16 mb-4 opacity-50" />
                            <p className="text-lg font-medium">Scan barcode to add items</p>
                            <p className="text-sm">Cart is empty</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {cart.map((item, index) => (
                                <div
                                    key={`${item.barcodeId}-${index}`}
                                    className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl"
                                >
                                    {/* Item Info */}
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-gray-900 dark:text-white truncate">
                                            {item.itemName}
                                        </p>
                                        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                                            <span>{item.colorName}</span>
                                            <span>•</span>
                                            <span>{item.itemCode}</span>
                                        </div>
                                    </div>

                                    {/* Unit Cost (Editable) */}
                                    <div className="w-24">
                                        <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Cost</label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={item.unitCost}
                                            onChange={(e) => updateCost(index, e.target.value)}
                                            className="w-full text-center py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm"
                                        />
                                    </div>

                                    {/* Quantity */}
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => updateQuantity(index, item.quantity - 1)}
                                            className="p-2 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                                        >
                                            <Minus className="w-4 h-4" />
                                        </button>
                                        <input
                                            type="number"
                                            min="1"
                                            value={item.quantity}
                                            onChange={(e) => updateQuantity(index, parseInt(e.target.value) || 1)}
                                            className="w-16 text-center py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white font-medium"
                                        />
                                        <button
                                            onClick={() => updateQuantity(index, item.quantity + 1)}
                                            className="p-2 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                                        >
                                            <Plus className="w-4 h-4" />
                                        </button>
                                    </div>

                                    {/* Line Total */}
                                    <div className="w-24 text-right">
                                        <p className="font-semibold text-gray-900 dark:text-white">
                                            {formatCurrency(item.unitCost * item.quantity)}
                                        </p>
                                    </div>

                                    {/* Remove */}
                                    <button
                                        onClick={() => removeItem(index)}
                                        className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-500/20 rounded-lg transition-colors"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Totals */}
                <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
                    <div className="flex justify-between items-center text-lg font-semibold">
                        <span className="text-gray-600 dark:text-gray-400">Total ({cart.length} items)</span>
                        <span className="text-2xl text-gray-900 dark:text-white">{formatCurrency(grandTotal)}</span>
                    </div>
                </div>
            </div>

            {/* Right Panel - Details */}
            <div className="w-full lg:w-96 flex flex-col gap-4">
                {/* Warehouse */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        <Warehouse className="w-4 h-4" />
                        Warehouse *
                    </label>
                    <select
                        value={selectedWarehouse}
                        onChange={(e) => setSelectedWarehouse(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                    >
                        <option value="">Select Warehouse</option>
                        {warehouses.map(w => (
                            <option key={w.warehouseId} value={w.warehouseId}>
                                {w.warehouseName}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Supplier */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        <Truck className="w-4 h-4" />
                        Supplier
                    </label>

                    <div className="flex gap-2 mb-3">
                        <button
                            onClick={() => setSupplierType('registered')}
                            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${supplierType === 'registered'
                                    ? 'bg-green-600 text-white'
                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                                }`}
                        >
                            Registered
                        </button>
                        <button
                            onClick={() => setSupplierType('manual')}
                            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${supplierType === 'manual'
                                    ? 'bg-green-600 text-white'
                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                                }`}
                        >
                            Manual
                        </button>
                    </div>

                    {supplierType === 'registered' ? (
                        <select
                            value={selectedSupplierId}
                            onChange={(e) => setSelectedSupplierId(e.target.value)}
                            className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                        >
                            <option value="">Select Supplier</option>
                            {suppliers.map(s => (
                                <option key={s._id} value={s._id}>
                                    {s.supplierName}
                                </option>
                            ))}
                        </select>
                    ) : (
                        <input
                            type="text"
                            value={manualSupplierName}
                            onChange={(e) => setManualSupplierName(e.target.value)}
                            placeholder="Supplier Name"
                            className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400"
                        />
                    )}
                </div>

                {/* Supplier Invoice */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        <Receipt className="w-4 h-4" />
                        Supplier Invoice #
                    </label>
                    <input
                        type="text"
                        value={supplierInvoiceNumber}
                        onChange={(e) => setSupplierInvoiceNumber(e.target.value)}
                        placeholder="Supplier's invoice number"
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400"
                    />
                </div>

                {/* Payment */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        <CreditCard className="w-4 h-4" />
                        Payment
                    </label>
                    <div className="grid grid-cols-2 gap-2 mb-3">
                        {['CASH', 'BANK', 'UPI', 'CREDIT'].map(method => (
                            <button
                                key={method}
                                onClick={() => setPaymentMethod(method)}
                                className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${paymentMethod === method
                                        ? 'bg-green-600 text-white'
                                        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                                    }`}
                            >
                                {method}
                            </button>
                        ))}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                        {['PAID', 'PARTIAL', 'PENDING'].map(status => (
                            <button
                                key={status}
                                onClick={() => setPaymentStatus(status)}
                                className={`py-2 px-3 rounded-lg text-xs font-medium transition-colors ${paymentStatus === status
                                        ? status === 'PAID' ? 'bg-green-600 text-white' :
                                            status === 'PENDING' ? 'bg-red-600 text-white' : 'bg-yellow-600 text-white'
                                        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                                    }`}
                            >
                                {status}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Notes */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        <FileText className="w-4 h-4" />
                        Notes
                    </label>
                    <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={2}
                        placeholder="Optional notes..."
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 resize-none"
                    />
                </div>

                {/* Submit */}
                <button
                    onClick={handleSubmit}
                    disabled={cart.length === 0 || !selectedWarehouse || createMutation.isPending}
                    className="w-full py-4 bg-green-600 text-white rounded-xl font-semibold text-lg hover:bg-green-700 disabled:bg-green-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                >
                    {createMutation.isPending ? (
                        <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Processing...
                        </>
                    ) : (
                        <>
                            <ShoppingBag className="w-5 h-5" />
                            Complete Purchase • {formatCurrency(grandTotal)}
                        </>
                    )}
                </button>

                {/* Cancel */}
                <button
                    onClick={() => navigate('/purchases')}
                    className="w-full py-3 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                    Cancel
                </button>
            </div>
        </div>
    );
};

export default PurchaseBillingPage;
