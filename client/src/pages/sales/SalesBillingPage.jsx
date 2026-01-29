/**
 * SalesBillingPage
 * Barcode-scan first billing interface.
 * 
 * CRITICAL RULES:
 * - Barcode scan auto-focus
 * - Scan same barcode increments quantity
 * - BarcodeValue NEVER displayed
 * - Stock validation from backend
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { barcodeApi } from '@/api/barcode.api';
import { createSale } from '@/api/sales.api';
import { getWarehouseSummary } from '@/api/warehouse.api';
import { getCustomers } from '@/api/customer.api';
import toast from 'react-hot-toast';
import {
    ScanLine,
    Trash2,
    Minus,
    Plus,
    ShoppingCart,
    User,
    CreditCard,
    FileText,
    Loader2,
    AlertCircle,
    Warehouse,
    X
} from 'lucide-react';

const SalesBillingPage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const barcodeInputRef = useRef(null);

    // State
    const [barcodeInput, setBarcodeInput] = useState('');
    const [cart, setCart] = useState([]);
    const [selectedWarehouse, setSelectedWarehouse] = useState('');
    const [customerType, setCustomerType] = useState('walkin'); // 'walkin' or 'registered'
    const [selectedCustomerId, setSelectedCustomerId] = useState('');
    const [walkinName, setWalkinName] = useState('');
    const [walkinPhone, setWalkinPhone] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('CASH');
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

    // Fetch customers
    const { data: customerData } = useQuery({
        queryKey: ['customers-list'],
        queryFn: () => getCustomers({ limit: 100 }),
        staleTime: 5 * 60 * 1000
    });
    const customers = customerData?.data || [];

    // Set default warehouse
    useEffect(() => {
        if (warehouses.length > 0 && !selectedWarehouse) {
            // If user has assigned warehouse, use it; otherwise first
            setSelectedWarehouse(user?.warehouseId || warehouses[0].warehouseId);
        }
    }, [warehouses, selectedWarehouse, user]);

    // Auto-focus barcode input
    useEffect(() => {
        barcodeInputRef.current?.focus();
    }, [cart]);

    // Calculate totals
    const subtotal = cart.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
    const grandTotal = subtotal; // Add discount/tax later if needed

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
                // Add new item
                setCart(prev => [...prev, {
                    barcodeId: scannedItem.barcodeId,
                    colorId: scannedItem.colorId,
                    colorName: scannedItem.colorName,
                    itemId: scannedItem.itemId,
                    itemCode: scannedItem.itemCode,
                    itemName: scannedItem.itemName,
                    unitPrice: scannedItem.finalPrice || 0,
                    quantity: 1
                }]);
                toast.success(`Added: ${scannedItem.itemName} - ${scannedItem.colorName}`);
            }

            // Clear input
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

    // Handle barcode input submit (Enter key)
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

    // Remove item
    const removeItem = (index) => {
        setCart(prev => prev.filter((_, idx) => idx !== index));
    };

    // Create sale mutation
    const createMutation = useMutation({
        mutationFn: createSale,
        onSuccess: (response) => {
            toast.success(response.message || 'Sale created successfully');
            // Navigate to the invoice view
            if (response.data?.invoice?._id) {
                navigate(`/sales/${response.data.invoice._id}`);
            } else {
                navigate('/sales');
            }
        },
        onError: (error) => {
            const message = error.response?.data?.message || error.message || 'Failed to create sale';
            toast.error(message);

            // If stock error, show details
            if (error.response?.data?.errors) {
                error.response.data.errors.forEach(err => {
                    toast.error(err.message || err);
                });
            }
        }
    });

    // Handle submit
    const handleSubmit = () => {
        // Validations
        if (cart.length === 0) {
            toast.error('Add at least one item to the cart');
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
                unitPrice: item.unitPrice
            })),
            paymentMethod,
            paymentStatus: 'PAID',
            notes: notes.trim() || undefined
        };

        // Customer info
        if (customerType === 'registered' && selectedCustomerId) {
            payload.customerId = selectedCustomerId;
        } else if (customerType === 'walkin') {
            if (walkinName.trim()) payload.customerName = walkinName.trim();
            if (walkinPhone.trim()) payload.customerPhone = walkinPhone.trim();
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
                        <ShoppingCart className="w-5 h-5" />
                        New Sale
                    </h1>
                </div>

                {/* Barcode Input */}
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <div className="relative">
                        <ScanLine className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-500" />
                        <input
                            ref={barcodeInputRef}
                            type="text"
                            value={barcodeInput}
                            onChange={(e) => setBarcodeInput(e.target.value)}
                            onKeyDown={handleBarcodeKeyDown}
                            placeholder="Scan barcode or enter code..."
                            disabled={isScanning}
                            className="w-full pl-12 pr-4 py-3 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-300 dark:border-blue-600 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg font-medium"
                            autoComplete="off"
                        />
                        {isScanning && (
                            <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-500 animate-spin" />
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

                                    {/* Price */}
                                    <div className="text-right">
                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                            {formatCurrency(item.unitPrice)}
                                        </p>
                                    </div>

                                    {/* Quantity Controls */}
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
                                            {formatCurrency(item.unitPrice * item.quantity)}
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

                {/* Customer */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        <User className="w-4 h-4" />
                        Customer
                    </label>

                    {/* Customer Type Toggle */}
                    <div className="flex gap-2 mb-3">
                        <button
                            onClick={() => setCustomerType('walkin')}
                            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${customerType === 'walkin'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                                }`}
                        >
                            Walk-in
                        </button>
                        <button
                            onClick={() => setCustomerType('registered')}
                            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${customerType === 'registered'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                                }`}
                        >
                            Registered
                        </button>
                    </div>

                    {customerType === 'walkin' ? (
                        <div className="space-y-3">
                            <input
                                type="text"
                                value={walkinName}
                                onChange={(e) => setWalkinName(e.target.value)}
                                placeholder="Customer Name (optional)"
                                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400"
                            />
                            <input
                                type="tel"
                                value={walkinPhone}
                                onChange={(e) => setWalkinPhone(e.target.value)}
                                placeholder="Phone (optional)"
                                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400"
                            />
                        </div>
                    ) : (
                        <select
                            value={selectedCustomerId}
                            onChange={(e) => setSelectedCustomerId(e.target.value)}
                            className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                        >
                            <option value="">Select Customer</option>
                            {customers.map(c => (
                                <option key={c._id} value={c._id}>
                                    {c.customerName} {c.phone ? `(${c.phone})` : ''}
                                </option>
                            ))}
                        </select>
                    )}
                </div>

                {/* Payment */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4">
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        <CreditCard className="w-4 h-4" />
                        Payment Method
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                        {['CASH', 'CARD', 'UPI', 'CREDIT'].map(method => (
                            <button
                                key={method}
                                onClick={() => setPaymentMethod(method)}
                                className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${paymentMethod === method
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                                    }`}
                            >
                                {method}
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
                            <ShoppingCart className="w-5 h-5" />
                            Complete Sale • {formatCurrency(grandTotal)}
                        </>
                    )}
                </button>

                {/* Cancel */}
                <button
                    onClick={() => navigate('/sales')}
                    className="w-full py-3 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                    Cancel
                </button>
            </div>
        </div>
    );
};

export default SalesBillingPage;
