/**
 * ReportsPage
 * Main reports dashboard with navigation to specific reports.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getDashboard } from '@/api/report.api';
import { useAuth } from '@/context/AuthContext';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import {
    BarChart3,
    TrendingUp,
    TrendingDown,
    ShoppingCart,
    Package,
    Boxes,
    Receipt,
    Users,
    ArrowRight,
    Calendar,
    DollarSign,
    Activity,
    AlertTriangle
} from 'lucide-react';

const ReportsPage = () => {
    const { isAdmin } = useAuth();

    // Fetch dashboard summary
    const { data, isLoading, error } = useQuery({
        queryKey: ['dashboard-summary'],
        queryFn: getDashboard,
        staleTime: 60 * 1000, // 1 min
        refetchInterval: 5 * 60 * 1000 // Refresh every 5 min
    });

    const summary = data?.data || {};

    // Format currency
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount || 0);
    };

    // Report categories
    const reportCategories = [
        {
            title: 'Sales Reports',
            icon: ShoppingCart,
            color: 'blue',
            description: 'Track sales performance and trends',
            links: [
                { label: 'Daily Sales', path: '/reports/sales/daily' },
                { label: 'Sales by Date Range', path: '/reports/sales/range' },
                { label: 'Sales by Product', path: '/reports/sales/by-product' },
                { label: 'Sales by Color', path: '/reports/sales/by-color' },
                { label: 'Sales by Customer', path: '/reports/sales/by-customer' }
            ]
        },
        {
            title: 'Purchase Reports',
            icon: Package,
            color: 'green',
            description: 'Track purchase activity and suppliers',
            links: [
                { label: 'Purchases by Date Range', path: '/reports/purchases/range' },
                { label: 'Purchases by Supplier', path: '/reports/purchases/by-supplier' }
            ]
        },
        {
            title: 'Stock Reports',
            icon: Boxes,
            color: 'purple',
            description: 'Monitor inventory levels and movements',
            links: [
                { label: 'Current Stock', path: '/reports/stock/current' },
                { label: 'Low Stock Alert', path: '/reports/stock/low' },
                { label: 'Warehouse Summary', path: '/reports/stock/warehouse' },
                ...(isAdmin ? [{ label: 'Stock Movement', path: '/reports/stock/movement', adminOnly: true }] : [])
            ]
        },
        {
            title: 'Expense Reports',
            icon: Receipt,
            color: 'orange',
            description: 'Track business expenses by category',
            links: [
                { label: 'Expense Summary', path: '/reports/expenses/summary' }
            ]
        },
        ...(isAdmin ? [{
            title: 'Audit Reports',
            icon: Activity,
            color: 'red',
            description: 'User activity and system audit',
            links: [
                { label: 'User Activity', path: '/reports/audit/activity', adminOnly: true },
                { label: 'Action Summary', path: '/reports/audit/actions', adminOnly: true }
            ]
        }] : [])
    ];

    // Color classes
    const colorClasses = {
        blue: {
            bg: 'bg-blue-100 dark:bg-blue-500/20',
            text: 'text-blue-600 dark:text-blue-400',
            border: 'border-blue-200 dark:border-blue-500/30'
        },
        green: {
            bg: 'bg-green-100 dark:bg-green-500/20',
            text: 'text-green-600 dark:text-green-400',
            border: 'border-green-200 dark:border-green-500/30'
        },
        purple: {
            bg: 'bg-purple-100 dark:bg-purple-500/20',
            text: 'text-purple-600 dark:text-purple-400',
            border: 'border-purple-200 dark:border-purple-500/30'
        },
        orange: {
            bg: 'bg-orange-100 dark:bg-orange-500/20',
            text: 'text-orange-600 dark:text-orange-400',
            border: 'border-orange-200 dark:border-orange-500/30'
        },
        red: {
            bg: 'bg-red-100 dark:bg-red-500/20',
            text: 'text-red-600 dark:text-red-400',
            border: 'border-red-200 dark:border-red-500/30'
        }
    };

    return (
        <div>
            {/* Header */}
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <BarChart3 className="w-6 h-6" />
                    Reports
                </h1>
                <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
                    Analytics and business insights
                </p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {isLoading ? (
                    <>
                        {[1, 2, 3, 4].map(i => (
                            <div key={i} className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50 animate-pulse">
                                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24 mb-2" />
                                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-32" />
                            </div>
                        ))}
                    </>
                ) : error ? (
                    <div className="col-span-full p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl text-red-600 dark:text-red-400">
                        Failed to load summary
                    </div>
                ) : (
                    <>
                        {/* Today's Sales */}
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm text-gray-500 dark:text-gray-400">Today's Sales</span>
                                <div className="p-2 bg-blue-100 dark:bg-blue-500/20 rounded-lg">
                                    <ShoppingCart className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                </div>
                            </div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {formatCurrency(summary.todaySales?.total || 0)}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                                {summary.todaySales?.count || 0} invoices
                            </p>
                        </div>

                        {/* Today's Purchases */}
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm text-gray-500 dark:text-gray-400">Today's Purchases</span>
                                <div className="p-2 bg-green-100 dark:bg-green-500/20 rounded-lg">
                                    <Package className="w-4 h-4 text-green-600 dark:text-green-400" />
                                </div>
                            </div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {formatCurrency(summary.todayPurchases?.total || 0)}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                                {summary.todayPurchases?.count || 0} bills
                            </p>
                        </div>

                        {/* Low Stock Items */}
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm text-gray-500 dark:text-gray-400">Low Stock Items</span>
                                <div className="p-2 bg-orange-100 dark:bg-orange-500/20 rounded-lg">
                                    <AlertTriangle className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                                </div>
                            </div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {summary.lowStockCount || 0}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                                Below reorder level
                            </p>
                        </div>

                        {/* Today's Expenses */}
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm text-gray-500 dark:text-gray-400">Today's Expenses</span>
                                <div className="p-2 bg-purple-100 dark:bg-purple-500/20 rounded-lg">
                                    <Receipt className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                                </div>
                            </div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                {formatCurrency(summary.todayExpenses?.total || 0)}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                                {summary.todayExpenses?.count || 0} entries
                            </p>
                        </div>
                    </>
                )}
            </div>

            {/* Report Categories */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {reportCategories.map((category) => {
                    const Icon = category.icon;
                    const colors = colorClasses[category.color];

                    return (
                        <div
                            key={category.title}
                            className={`bg-white dark:bg-gray-800 rounded-xl border ${colors.border} overflow-hidden`}
                        >
                            {/* Category Header */}
                            <div className={`px-4 py-3 ${colors.bg} flex items-center gap-3`}>
                                <Icon className={`w-5 h-5 ${colors.text}`} />
                                <div>
                                    <h3 className={`font-semibold ${colors.text}`}>{category.title}</h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">{category.description}</p>
                                </div>
                            </div>

                            {/* Links */}
                            <div className="p-2">
                                {category.links.map((link) => (
                                    <Link
                                        key={link.path}
                                        to={link.path}
                                        className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors group"
                                    >
                                        <span className="text-sm text-gray-700 dark:text-gray-300">{link.label}</span>
                                        <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200 transition-colors" />
                                    </Link>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default ReportsPage;
