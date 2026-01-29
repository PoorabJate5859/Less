/**
 * Dashboard Page
 * Role-based dashboard with stats and charts.
 * Supports light and dark themes.
 */

import { useAuth } from '@/context/AuthContext';
import CardSkeleton from '@/components/skeletons/CardSkeleton';
import {
    TrendingUp,
    TrendingDown,
    Package,
    AlertTriangle,
    ShoppingCart,
    Wallet
} from 'lucide-react';
import { useState, useEffect } from 'react';
import api from '@/api/client';

const StatCard = ({ title, value, subtitle, icon: Icon, color, trend }) => {
    const colors = {
        blue: 'bg-blue-600/10 text-blue-500 dark:text-blue-400',
        green: 'bg-green-600/10 text-green-500 dark:text-green-400',
        yellow: 'bg-yellow-600/10 text-yellow-500 dark:text-yellow-400',
        red: 'bg-red-600/10 text-red-500 dark:text-red-400',
        purple: 'bg-purple-600/10 text-purple-500 dark:text-purple-400'
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700/50 shadow-sm">
            <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${colors[color]}`}>
                    <Icon className="w-6 h-6" />
                </div>
                {trend && (
                    <span className={`text-sm ${trend > 0 ? 'text-green-500 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
                        {trend > 0 ? '+' : ''}{trend}%
                    </span>
                )}
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                {typeof value === 'number' ? value.toLocaleString('en-IN') : value}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">{title}</p>
            {subtitle && (
                <p className="text-gray-500 dark:text-gray-500 text-xs mt-1">{subtitle}</p>
            )}
        </div>
    );
};

const DashboardPage = () => {
    const { user, isAdmin } = useAuth();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const response = await api.get('/reports/dashboard');
                if (response.data.success) {
                    setStats(response.data.data);
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();
    }, []);

    if (loading) {
        return (
            <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Dashboard</h1>
                <CardSkeleton count={4} />
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                <p className="text-red-500 dark:text-red-400">{error}</p>
            </div>
        );
    }

    return (
        <div>
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    Welcome back, {user?.fullName}
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                    Here's what's happening with your store today.
                </p>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard
                    title="Today's Sales"
                    value={`₹${stats?.todaySales?.toLocaleString('en-IN') || 0}`}
                    subtitle={`${stats?.todaySalesCount || 0} invoices`}
                    icon={TrendingUp}
                    color="green"
                />
                <StatCard
                    title="Month Sales"
                    value={`₹${stats?.monthSales?.toLocaleString('en-IN') || 0}`}
                    subtitle={`${stats?.monthSalesCount || 0} invoices`}
                    icon={ShoppingCart}
                    color="blue"
                />
                <StatCard
                    title="Today's Purchases"
                    value={`₹${stats?.todayPurchases?.toLocaleString('en-IN') || 0}`}
                    subtitle={`${stats?.todayPurchasesCount || 0} bills`}
                    icon={TrendingDown}
                    color="purple"
                />
                <StatCard
                    title="Low Stock Items"
                    value={stats?.lowStockItems || 0}
                    subtitle="Items below threshold"
                    icon={AlertTriangle}
                    color={stats?.lowStockItems > 0 ? 'red' : 'green'}
                />
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700/50 shadow-sm">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h3>
                    <div className="space-y-3">
                        <a
                            href="/sales/new"
                            className="flex items-center gap-3 p-3 bg-blue-600/10 hover:bg-blue-600/20 rounded-lg text-blue-600 dark:text-blue-400 transition-colors"
                        >
                            <ShoppingCart className="w-5 h-5" />
                            <span>New Sale</span>
                        </a>
                        <a
                            href="/purchases/new"
                            className="flex items-center gap-3 p-3 bg-purple-600/10 hover:bg-purple-600/20 rounded-lg text-purple-600 dark:text-purple-400 transition-colors"
                        >
                            <Package className="w-5 h-5" />
                            <span>Stock Inward</span>
                        </a>
                        {isAdmin && (
                            <a
                                href="/reports"
                                className="flex items-center gap-3 p-3 bg-green-600/10 hover:bg-green-600/20 rounded-lg text-green-600 dark:text-green-400 transition-colors"
                            >
                                <Wallet className="w-5 h-5" />
                                <span>View Reports</span>
                            </a>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardPage;
