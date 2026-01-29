/**
 * App.jsx
 * Main application with routing and providers.
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Context
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';

// Guards
import { ProtectedRoute, PublicRoute } from '@/auth/RouteGuard';

// Layouts
import AdminLayout from '@/layouts/AdminLayout';
import StaffLayout from '@/layouts/StaffLayout';

// Pages
import LoginPage from '@/pages/auth/LoginPage';
import DashboardPage from '@/pages/dashboard/DashboardPage';
import CategoriesPage from '@/pages/inventory/CategoriesPage';
import ProductsPage from '@/pages/inventory/ProductsPage';
import ProductDetailPage from '@/pages/inventory/ProductDetailPage';
import StockPage from '@/pages/inventory/StockPage';
import SalesListPage from '@/pages/sales/SalesListPage';
import SalesBillingPage from '@/pages/sales/SalesBillingPage';
import SalesViewPage from '@/pages/sales/SalesViewPage';
import PurchaseListPage from '@/pages/purchases/PurchaseListPage';
import PurchaseBillingPage from '@/pages/purchases/PurchaseBillingPage';
import PurchaseViewPage from '@/pages/purchases/PurchaseViewPage';
import ReturnsPage from '@/pages/returns/ReturnsPage';
import SalesReturnCreatePage from '@/pages/returns/SalesReturnCreatePage';
import SalesReturnViewPage from '@/pages/returns/SalesReturnViewPage';
import PurchaseReturnCreatePage from '@/pages/returns/PurchaseReturnCreatePage';
import PurchaseReturnViewPage from '@/pages/returns/PurchaseReturnViewPage';
import ExpensesPage from '@/pages/expenses/ExpensesPage';
import ExpenseViewPage from '@/pages/expenses/ExpenseViewPage';

// Party Pages
import CustomersPage from '@/pages/parties/CustomersPage';
import SuppliersPage from '@/pages/parties/SuppliersPage';

// Reports Pages
import ReportsPage from '@/pages/reports/ReportsPage';
import SalesDailyReport from '@/pages/reports/sales/SalesDailyReport';
import SalesRangeReport from '@/pages/reports/sales/SalesRangeReport';
import SalesByProductReport from '@/pages/reports/sales/SalesByProductReport';
import SalesByColorReport from '@/pages/reports/sales/SalesByColorReport';
import SalesByCustomerReport from '@/pages/reports/sales/SalesByCustomerReport';
import PurchasesRangeReport from '@/pages/reports/purchases/PurchasesRangeReport';
import PurchasesBySupplierReport from '@/pages/reports/purchases/PurchasesBySupplierReport';
import CurrentStockReport from '@/pages/reports/stock/CurrentStockReport';
import LowStockReport from '@/pages/reports/stock/LowStockReport';
import WarehouseStockReport from '@/pages/reports/stock/WarehouseStockReport';
import StockMovementReport from '@/pages/reports/stock/StockMovementReport';
import ExpenseSummaryReport from '@/pages/reports/expenses/ExpenseSummaryReport';
import UserActivityReport from '@/pages/reports/audit/UserActivityReport';
import ActionSummaryReport from '@/pages/reports/audit/ActionSummaryReport';

// Query Client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30000
    }
  }
});

// Layout Wrapper - Chooses layout based on role
const LayoutWrapper = ({ children }) => {
  const { isAdmin } = useAuth();

  if (isAdmin) {
    return <AdminLayout>{children}</AdminLayout>;
  }

  return <StaffLayout>{children}</StaffLayout>;
};

// Protected Layout Route
const ProtectedLayout = () => {
  const { isAdmin } = useAuth();
  return isAdmin ? <AdminLayout /> : <StaffLayout />;
};

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />

      {/* Protected Routes */}
      <Route
        element={
          <ProtectedRoute>
            <ProtectedLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />

        {/* Inventory routes */}
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/stock" element={<StockPage />} />

        {/* Transactions routes */}
        <Route path="/sales" element={<SalesListPage />} />
        <Route path="/sales/new" element={<SalesBillingPage />} />
        <Route path="/sales/:id" element={<SalesViewPage />} />
        <Route path="/purchases" element={<PurchaseListPage />} />
        <Route path="/purchases/new" element={<PurchaseBillingPage />} />
        <Route path="/purchases/:id" element={<PurchaseViewPage />} />
        <Route path="/returns" element={<ReturnsPage />} />
        <Route path="/returns/sales/new" element={<SalesReturnCreatePage />} />
        <Route path="/returns/sales/:id" element={<SalesReturnViewPage />} />
        <Route path="/returns/purchase/new" element={<PurchaseReturnCreatePage />} />
        <Route path="/returns/purchase/:id" element={<PurchaseReturnViewPage />} />
        <Route path="/expenses" element={<ExpensesPage />} />
        <Route path="/expenses/:id" element={<ExpenseViewPage />} />

        {/* Party routes */}
        <Route path="/suppliers" element={<SuppliersPage />} />
        <Route path="/customers" element={<CustomersPage />} />

        {/* Reports */}
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/reports/sales/daily" element={<SalesDailyReport />} />
        <Route path="/reports/sales/range" element={<SalesRangeReport />} />
        <Route path="/reports/sales/by-product" element={<SalesByProductReport />} />
        <Route path="/reports/sales/by-color" element={<SalesByColorReport />} />
        <Route path="/reports/sales/by-customer" element={<SalesByCustomerReport />} />
        <Route path="/reports/purchases/range" element={<PurchasesRangeReport />} />
        <Route path="/reports/purchases/by-supplier" element={<PurchasesBySupplierReport />} />
        <Route path="/reports/stock/current" element={<CurrentStockReport />} />
        <Route path="/reports/stock/low" element={<LowStockReport />} />
        <Route path="/reports/stock/warehouse" element={<WarehouseStockReport />} />
        <Route path="/reports/stock/movement" element={<StockMovementReport />} />
        <Route path="/reports/expenses/summary" element={<ExpenseSummaryReport />} />
        <Route path="/reports/audit/activity" element={<UserActivityReport />} />
        <Route path="/reports/audit/actions" element={<ActionSummaryReport />} />
      </Route>

      {/* Redirect root to dashboard */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

// Placeholder Page Component
const PlaceholderPage = ({ title, adminOnly }) => {
  const { isAdmin } = useAuth();

  if (adminOnly && !isAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-red-500 dark:text-red-400 mb-2">Access Denied</h2>
          <p className="text-gray-600 dark:text-gray-400">This page is for administrators only.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">{title}</h1>
      <div className="bg-white dark:bg-gray-800 rounded-xl p-8 border border-gray-200 dark:border-gray-700/50 text-center shadow-sm">
        <p className="text-gray-600 dark:text-gray-400">This page is under construction.</p>
        <p className="text-gray-500 dark:text-gray-500 text-sm mt-2">Coming soon...</p>
      </div>
    </div>
  );
};

// 404 Page
const NotFoundPage = () => (
  <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center">
    <div className="text-center">
      <h1 className="text-6xl font-bold text-gray-400 dark:text-gray-600 mb-4">404</h1>
      <p className="text-xl text-gray-600 dark:text-gray-400 mb-6">Page not found</p>
      <a
        href="/dashboard"
        className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
      >
        Go to Dashboard
      </a>
    </div>
  </div>
);

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: '#1f2937',
                  color: '#fff',
                  border: '1px solid #374151'
                },
                success: {
                  iconTheme: {
                    primary: '#10b981',
                    secondary: '#fff'
                  }
                },
                error: {
                  iconTheme: {
                    primary: '#ef4444',
                    secondary: '#fff'
                  }
                }
              }}
            />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
