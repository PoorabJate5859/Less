/**
 * Admin Layout
 * Full sidebar navigation for admin users.
 */

import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import {
    LayoutDashboard,
    ShoppingCart,
    Package,
    Tags,
    Palette,
    Barcode,
    Warehouse,
    TrendingUp,
    TrendingDown,
    RotateCcw,
    Receipt,
    Users,
    Building2,
    BarChart3,
    Settings,
    LogOut,
    Menu,
    X,
    ChevronDown,
    Sun,
    Moon
} from 'lucide-react';

const AdminLayout = () => {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [inventoryOpen, setInventoryOpen] = useState(false);
    const [transactionsOpen, setTransactionsOpen] = useState(false);
    const [partiesOpen, setPartiesOpen] = useState(false);

    const { user, logout } = useAuth();
    const { isDark, toggleTheme } = useTheme();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const navLinkClass = ({ isActive }) =>
        `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${isActive
            ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
            : 'text-gray-400 hover:bg-gray-700/50 hover:text-white'
        }`;

    const subNavLinkClass = ({ isActive }) =>
        `flex items-center gap-3 px-4 py-2 pl-12 rounded-lg transition-all duration-200 text-sm ${isActive
            ? 'bg-blue-600/20 text-blue-400'
            : 'text-gray-400 hover:bg-gray-700/50 hover:text-white'
        }`;

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex">
            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transform transition-transform duration-300 lg:relative lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
            >
                {/* Logo */}
                <div className="h-16 flex items-center justify-between px-6 border-b border-gray-200 dark:border-gray-700">
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                        <span className="text-blue-500">Less</span> POS
                    </h1>
                    <button
                        onClick={() => setSidebarOpen(false)}
                        className="lg:hidden text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="p-4 space-y-2 overflow-y-auto h-[calc(100vh-8rem)]">
                    <NavLink to="/dashboard" className={({ isActive }) =>
                        `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${isActive
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50 hover:text-gray-900 dark:hover:text-white'
                        }`
                    }>
                        <LayoutDashboard className="w-5 h-5" />
                        <span>Dashboard</span>
                    </NavLink>

                    {/* Inventory Group */}
                    <div>
                        <button
                            onClick={() => setInventoryOpen(!inventoryOpen)}
                            className="w-full flex items-center justify-between px-4 py-3 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50 hover:text-gray-900 dark:hover:text-white transition-all"
                        >
                            <div className="flex items-center gap-3">
                                <Package className="w-5 h-5" />
                                <span>Inventory</span>
                            </div>
                            <ChevronDown className={`w-4 h-4 transition-transform ${inventoryOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {inventoryOpen && (
                            <div className="mt-1 space-y-1">
                                <NavLink to="/categories" className={subNavLinkClass}>
                                    <Tags className="w-4 h-4" />
                                    <span>Categories</span>
                                </NavLink>
                                <NavLink to="/products" className={subNavLinkClass}>
                                    <Package className="w-4 h-4" />
                                    <span>Products</span>
                                </NavLink>
                                <NavLink to="/stock" className={subNavLinkClass}>
                                    <Warehouse className="w-4 h-4" />
                                    <span>Stock</span>
                                </NavLink>
                            </div>
                        )}
                    </div>

                    {/* Transactions Group */}
                    <div>
                        <button
                            onClick={() => setTransactionsOpen(!transactionsOpen)}
                            className="w-full flex items-center justify-between px-4 py-3 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50 hover:text-gray-900 dark:hover:text-white transition-all"
                        >
                            <div className="flex items-center gap-3">
                                <ShoppingCart className="w-5 h-5" />
                                <span>Transactions</span>
                            </div>
                            <ChevronDown className={`w-4 h-4 transition-transform ${transactionsOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {transactionsOpen && (
                            <div className="mt-1 space-y-1">
                                <NavLink to="/sales" className={subNavLinkClass}>
                                    <TrendingUp className="w-4 h-4" />
                                    <span>Sales</span>
                                </NavLink>
                                <NavLink to="/purchases" className={subNavLinkClass}>
                                    <TrendingDown className="w-4 h-4" />
                                    <span>Purchases</span>
                                </NavLink>
                                <NavLink to="/returns" className={subNavLinkClass}>
                                    <RotateCcw className="w-4 h-4" />
                                    <span>Returns</span>
                                </NavLink>
                                <NavLink to="/expenses" className={subNavLinkClass}>
                                    <Receipt className="w-4 h-4" />
                                    <span>Expenses</span>
                                </NavLink>
                            </div>
                        )}
                    </div>

                    {/* Parties Group */}
                    <div>
                        <button
                            onClick={() => setPartiesOpen(!partiesOpen)}
                            className="w-full flex items-center justify-between px-4 py-3 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50 hover:text-gray-900 dark:hover:text-white transition-all"
                        >
                            <div className="flex items-center gap-3">
                                <Users className="w-5 h-5" />
                                <span>Parties</span>
                            </div>
                            <ChevronDown className={`w-4 h-4 transition-transform ${partiesOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {partiesOpen && (
                            <div className="mt-1 space-y-1">
                                <NavLink to="/suppliers" className={subNavLinkClass}>
                                    <Building2 className="w-4 h-4" />
                                    <span>Suppliers</span>
                                </NavLink>
                                <NavLink to="/customers" className={subNavLinkClass}>
                                    <Users className="w-4 h-4" />
                                    <span>Customers</span>
                                </NavLink>
                            </div>
                        )}
                    </div>

                    <NavLink to="/reports" className={navLinkClass}>
                        <BarChart3 className="w-5 h-5" />
                        <span>Reports</span>
                    </NavLink>
                </nav>

                {/* User Info */}
                <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center">
                                <span className="text-white font-medium">
                                    {user?.fullName?.charAt(0) || 'A'}
                                </span>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-900 dark:text-white">{user?.fullName}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{user?.role}</p>
                            </div>
                        </div>
                        <button
                            onClick={handleLogout}
                            className="p-2 text-gray-500 dark:text-gray-400 hover:text-red-500 transition-colors"
                            title="Logout"
                        >
                            <LogOut className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-h-screen">
                {/* Top Bar */}
                <header className="h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-6">
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="lg:hidden text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                    >
                        <Menu className="w-6 h-6" />
                    </button>
                    <div className="flex-1" />
                    <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-500 dark:text-gray-400 hidden sm:block">
                            {new Date().toLocaleDateString('en-IN', {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                            })}
                        </span>
                        {/* Theme Toggle */}
                        <button
                            onClick={toggleTheme}
                            className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white transition-all"
                            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                        >
                            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>
                    </div>
                </header>

                {/* Page Content */}
                <main className="flex-1 p-6 overflow-auto">
                    <Outlet />
                </main>
            </div>

            {/* Mobile Overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}
        </div>
    );
};

export default AdminLayout;
