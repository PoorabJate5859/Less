/**
 * Product Detail Page - View product with colors
 * Admin can edit/disable product and manage colors
 */

import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    ArrowLeft, Edit2, Power, PowerOff, Plus, Package,
    Palette, Printer, AlertTriangle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { productApi, colorApi } from '@/api';
import { useAuth } from '@/context/AuthContext';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import ConfirmModal from '@/components/common/ConfirmModal';
import CardSkeleton from '@/components/skeletons/CardSkeleton';
import ProductDrawer from '@/components/drawers/ProductDrawer';
import ColorDrawer from '@/components/drawers/ColorDrawer';

export default function ProductDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { isAdmin } = useAuth();

    const [productDrawerOpen, setProductDrawerOpen] = useState(false);
    const [colorDrawerOpen, setColorDrawerOpen] = useState(false);
    const [editingColor, setEditingColor] = useState(null);
    const [confirmProductDisable, setConfirmProductDisable] = useState(false);
    const [confirmColorDisable, setConfirmColorDisable] = useState({ isOpen: false, color: null });

    // Fetch product with colors
    const { data, isLoading, error } = useQuery({
        queryKey: ['product', id],
        queryFn: () => productApi.getById(id),
    });

    // Disable product mutation
    const disableProductMutation = useMutation({
        mutationFn: () => productApi.disable(id),
        onSuccess: () => {
            toast.success('Product disabled');
            queryClient.invalidateQueries({ queryKey: ['product', id] });
            queryClient.invalidateQueries({ queryKey: ['products'] });
            setConfirmProductDisable(false);
        },
        onError: (err) => toast.error(err.message || 'Failed to disable product'),
    });

    // Enable product mutation
    const enableProductMutation = useMutation({
        mutationFn: () => productApi.enable(id),
        onSuccess: () => {
            toast.success('Product enabled');
            queryClient.invalidateQueries({ queryKey: ['product', id] });
            queryClient.invalidateQueries({ queryKey: ['products'] });
        },
        onError: (err) => toast.error(err.message || 'Failed to enable product'),
    });

    // Disable color mutation
    const disableColorMutation = useMutation({
        mutationFn: (colorId) => colorApi.disable(colorId),
        onSuccess: () => {
            toast.success('Color disabled');
            queryClient.invalidateQueries({ queryKey: ['product', id] });
            setConfirmColorDisable({ isOpen: false, color: null });
        },
        onError: (err) => toast.error(err.message || 'Failed to disable color'),
    });

    // Enable color mutation
    const enableColorMutation = useMutation({
        mutationFn: (colorId) => colorApi.enable(colorId),
        onSuccess: () => {
            toast.success('Color enabled');
            queryClient.invalidateQueries({ queryKey: ['product', id] });
        },
        onError: (err) => toast.error(err.message || 'Failed to enable color'),
    });

    const product = data?.data;
    const colors = product?.colors || [];

    const handleToggleProductStatus = () => {
        if (product.isDisabled) {
            enableProductMutation.mutate();
        } else {
            setConfirmProductDisable(true);
        }
    };

    const handleAddColor = () => {
        setEditingColor(null);
        setColorDrawerOpen(true);
    };

    const handleEditColor = (color) => {
        setEditingColor(color);
        setColorDrawerOpen(true);
    };

    const handleToggleColorStatus = (color) => {
        if (color.isDisabled) {
            enableColorMutation.mutate(color._id);
        } else {
            setConfirmColorDisable({ isOpen: true, color });
        }
    };

    const handlePrintBarcode = (color) => {
        // Navigate to print or trigger print
        toast.success(`Print barcode for ${color.name}`);
        // TODO: Implement actual print functionality
    };

    if (isLoading) {
        return (
            <div className="p-6">
                <CardSkeleton count={3} />
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6">
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg p-4 text-red-700 dark:text-red-400">
                    Failed to load product: {error.message}
                </div>
            </div>
        );
    }

    if (!product) {
        return (
            <div className="p-6">
                <EmptyState
                    icon={Package}
                    title="Product not found"
                    description="The product you're looking for doesn't exist."
                    actionLabel="Go Back"
                    onAction={() => navigate('/inventory/products')}
                />
            </div>
        );
    }

    return (
        <div className="p-6">
            {/* Back button */}
            <button
                onClick={() => navigate('/inventory/products')}
                className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-6"
            >
                <ArrowLeft size={20} />
                <span>Back to Products</span>
            </button>

            {/* Product Info Card */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700/50 p-6 mb-6">
                <div className="flex flex-col md:flex-row justify-between gap-4">
                    <div className="flex items-start gap-4">
                        <div className="h-16 w-16 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                            <Package className="text-white" size={32} />
                        </div>
                        <div>
                            <div className="flex items-center gap-3">
                                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{product.name}</h1>
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${product.isDisabled
                                    ? 'bg-red-100 dark:bg-red-500/20 text-red-800 dark:text-red-400'
                                    : 'bg-green-100 dark:bg-green-500/20 text-green-800 dark:text-green-400'
                                    }`}>
                                    {product.isDisabled ? 'Disabled' : 'Active'}
                                </span>
                            </div>
                            {product.code && (
                                <p className="text-gray-500 dark:text-gray-400 font-mono mt-1">{product.code}</p>
                            )}
                            <p className="text-gray-600 dark:text-gray-400 mt-1">{product.category?.name || 'No Category'}</p>
                        </div>
                    </div>

                    {isAdmin && (
                        <div className="flex items-start gap-2">
                            <Button
                                variant="outline"
                                onClick={() => setProductDrawerOpen(true)}
                                icon={Edit2}
                            >
                                Edit
                            </Button>
                            <Button
                                variant={product.isDisabled ? 'outline' : 'danger'}
                                onClick={handleToggleProductStatus}
                                loading={disableProductMutation.isPending || enableProductMutation.isPending}
                            >
                                {product.isDisabled ? 'Enable' : 'Disable'}
                            </Button>
                        </div>
                    )}
                </div>

                {/* Product Details Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Selling Price</p>
                        <p className="text-xl font-semibold text-gray-900 dark:text-white">₹{product.sellingPrice?.toFixed(2)}</p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Cost Price</p>
                        <p className="text-xl font-semibold text-gray-900 dark:text-white">₹{product.costPrice?.toFixed(2) || '0.00'}</p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Unit</p>
                        <p className="text-xl font-semibold text-gray-900 dark:text-white">{product.unit || 'pcs'}</p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">GST Rate</p>
                        <p className="text-xl font-semibold text-gray-900 dark:text-white">{product.gstRate || 0}%</p>
                    </div>
                </div>

                {product.description && (
                    <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Description</p>
                        <p className="text-gray-700 dark:text-gray-300">{product.description}</p>
                    </div>
                )}
            </div>

            {/* Colors Section */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700/50 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Colors & Barcodes</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Each color has a unique barcode</p>
                    </div>
                    {isAdmin && (
                        <Button onClick={handleAddColor} icon={Plus} size="sm">
                            Add Color
                        </Button>
                    )}
                </div>

                {colors.length === 0 ? (
                    <div className="p-8">
                        <EmptyState
                            icon={Palette}
                            title="No colors added"
                            description="Add colors to generate barcodes for this product"
                            actionLabel={isAdmin ? "Add Color" : undefined}
                            onAction={isAdmin ? handleAddColor : undefined}
                        />
                    </div>
                ) : (
                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                        {colors.map((color) => (
                            <div
                                key={color._id}
                                className={`px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 ${color.isDisabled ? 'opacity-60 bg-gray-50 dark:bg-gray-700/50' : ''
                                    }`}
                            >
                                <div className="flex items-center gap-4">
                                    {/* Color Preview */}
                                    <div
                                        className="h-10 w-10 rounded-lg border border-gray-200 dark:border-gray-600 shadow-sm"
                                        style={{ backgroundColor: color.hexCode || '#gray' }}
                                    />
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-gray-900 dark:text-white">{color.name}</span>
                                            {color.isDisabled && (
                                                <span className="px-2 py-0.5 bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400 rounded text-xs">
                                                    Disabled
                                                </span>
                                            )}
                                        </div>
                                        {color.barcode && (
                                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                                Barcode ID: {color.barcode._id?.slice(-8) || 'N/A'}
                                                {color.barcode.printCount > 0 && (
                                                    <span className="ml-2 text-blue-600 dark:text-blue-400">
                                                        (Printed {color.barcode.printCount}x)
                                                    </span>
                                                )}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    {/* Print Barcode */}
                                    <button
                                        onClick={() => handlePrintBarcode(color)}
                                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/20 rounded-lg transition-colors"
                                        title="Print Barcode"
                                    >
                                        <Printer size={18} />
                                    </button>

                                    {isAdmin && (
                                        <>
                                            {/* Edit */}
                                            <button
                                                onClick={() => handleEditColor(color)}
                                                className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/20 rounded-lg transition-colors"
                                                title="Edit Color"
                                            >
                                                <Edit2 size={18} />
                                            </button>

                                            {/* Toggle Status */}
                                            <button
                                                onClick={() => handleToggleColorStatus(color)}
                                                disabled={disableColorMutation.isPending || enableColorMutation.isPending}
                                                className={`p-2 rounded-lg transition-colors ${color.isDisabled
                                                    ? 'text-gray-500 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-500/20'
                                                    : 'text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/20'
                                                    }`}
                                                title={color.isDisabled ? 'Enable Color' : 'Disable Color'}
                                            >
                                                {color.isDisabled ? <Power size={18} /> : <PowerOff size={18} />}
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Warning for products with no active colors */}
                {colors.length > 0 && colors.every(c => c.isDisabled) && (
                    <div className="px-6 py-3 bg-yellow-50 dark:bg-yellow-500/10 border-t border-yellow-100 dark:border-yellow-500/30 flex items-center gap-2 text-yellow-800 dark:text-yellow-400">
                        <AlertTriangle size={18} />
                        <span className="text-sm">All colors are disabled. This product cannot be scanned.</span>
                    </div>
                )}
            </div>

            {/* Drawers */}
            {isAdmin && (
                <>
                    <ProductDrawer
                        isOpen={productDrawerOpen}
                        onClose={() => setProductDrawerOpen(false)}
                        product={product}
                    />
                    <ColorDrawer
                        isOpen={colorDrawerOpen}
                        onClose={() => {
                            setColorDrawerOpen(false);
                            setEditingColor(null);
                        }}
                        productId={id}
                        color={editingColor}
                    />
                </>
            )}

            {/* Confirm Product Disable Modal */}
            <ConfirmModal
                isOpen={confirmProductDisable}
                onClose={() => setConfirmProductDisable(false)}
                onConfirm={() => disableProductMutation.mutate()}
                title="Disable Product?"
                message={`Disable "${product?.name}"? It will not appear in billing.`}
                confirmLabel="Disable Product"
                cancelLabel="Cancel"
                variant="danger"
                isLoading={disableProductMutation.isPending}
            />

            {/* Confirm Color Disable Modal */}
            <ConfirmModal
                isOpen={confirmColorDisable.isOpen}
                onClose={() => setConfirmColorDisable({ isOpen: false, color: null })}
                onConfirm={() => confirmColorDisable.color && disableColorMutation.mutate(confirmColorDisable.color._id)}
                title="Disable Color?"
                message={`Disable color "${confirmColorDisable.color?.name}"? Its barcode will not work.`}
                confirmLabel="Disable Color"
                cancelLabel="Cancel"
                variant="danger"
                isLoading={disableColorMutation.isPending}
            />
        </div>
    );
}
