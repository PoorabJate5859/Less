# Role & Permission Matrix

## Overview
This document defines the access control matrix for all API modules.
- **Admin**: Full system access
- **Staff**: Warehouse-restricted access, read-only for master data

---

## Permission Matrix

| Module | Endpoint | Admin | Staff | Notes |
|--------|----------|:-----:|:-----:|-------|
| **AUTH** |
| Login | POST /api/auth/login | ✅ | ✅ | Public |
| Logout | POST /api/auth/logout | ✅ | ✅ | |
| Profile | GET /api/auth/me | ✅ | ✅ | |
| Change Password | POST /api/auth/change-password | ✅ | ✅ | Own password only |
| **USERS** |
| List Users | GET /api/users | ✅ | ❌ | |
| Create User | POST /api/users | ✅ | ❌ | |
| Update User | PUT /api/users/:id | ✅ | ❌ | |
| Reset Password | POST /api/users/:id/reset-password | ✅ | ❌ | |
| **CATEGORIES** |
| List Categories | GET /api/categories | ✅ | ✅ | Read access |
| Create Category | POST /api/categories | ✅ | ❌ | |
| Update Category | PUT /api/categories/:id | ✅ | ❌ | |
| Disable Category | PATCH /api/categories/:id/disable | ✅ | ❌ | |
| **PRODUCTS** |
| List Products | GET /api/products | ✅ | ✅ | Read access |
| Get Product | GET /api/products/:id | ✅ | ✅ | |
| Create Product | POST /api/products | ✅ | ❌ | |
| Update Product | PUT /api/products/:id | ✅ | ❌ | |
| Disable Product | PATCH /api/products/:id/disable | ✅ | ❌ | |
| **COLORS** |
| List Colors | GET /api/products/:id/colors | ✅ | ✅ | Read access |
| Get Color | GET /api/colors/:id | ✅ | ✅ | |
| Create Color | POST /api/products/:id/colors | ✅ | ❌ | Generates barcode |
| Update Color | PUT /api/colors/:id | ✅ | ❌ | |
| Disable Color | PATCH /api/colors/:id/disable | ✅ | ❌ | |
| **BARCODES** |
| List Barcodes | GET /api/barcodes | ✅ | ❌ | Admin diagnostics |
| Lookup Barcode | GET /api/barcodes/lookup/:id | ✅ | ✅ | |
| Scan Barcode | GET /api/barcodes/scan/:value | ✅ | ✅ | For billing |
| Print Barcode | POST /api/barcodes/:id/print | ✅ | ✅ | |
| **STOCK** |
| View Stock | GET /api/stock/* | ✅ | ✅ | Warehouse-restricted for staff |
| Stock Ledger | GET /api/stock/ledger | ✅ | ✅ | |
| Stock Adjustment | POST /api/stock/adjustment | ✅ | ❌ | Creates ledger entry |
| **SALES** |
| List Invoices | GET /api/sales | ✅ | ✅ | Warehouse-restricted for staff |
| View Invoice | GET /api/sales/:id | ✅ | ✅ | |
| Create Invoice | POST /api/sales | ✅ | ✅ | Warehouse-restricted for staff |
| Update Invoice | PUT /api/sales/:id | ✅ | ✅ | |
| Cancel Invoice | DELETE /api/sales/:id | ✅ | ✅ | |
| Print Invoice | POST /api/sales/:id/print | ✅ | ✅ | |
| **PURCHASES** |
| List Purchases | GET /api/purchases | ✅ | ✅ | Warehouse-restricted for staff |
| View Purchase | GET /api/purchases/:id | ✅ | ✅ | |
| Create Purchase | POST /api/purchases | ✅ | ✅ | Warehouse-restricted for staff |
| Update Purchase | PUT /api/purchases/:id | ✅ | ✅ | |
| Cancel Purchase | DELETE /api/purchases/:id | ✅ | ✅ | |
| **SALES RETURNS** |
| List Returns | GET /api/sales-returns | ✅ | ✅ | |
| View Return | GET /api/sales-returns/:id | ✅ | ✅ | |
| Create Return | POST /api/sales-returns | ✅ | ✅ | Warehouse-restricted |
| **PURCHASE RETURNS** |
| List Returns | GET /api/purchase-returns | ✅ | ✅ | |
| View Return | GET /api/purchase-returns/:id | ✅ | ✅ | |
| Create Return | POST /api/purchase-returns | ✅ | ✅ | Warehouse-restricted |
| **EXPENSES** |
| List Expenses | GET /api/expenses | ✅ | ✅ | |
| View Expense | GET /api/expenses/:id | ✅ | ✅ | |
| Create Expense | POST /api/expenses | ✅ | ✅ | |
| Update Expense | PUT /api/expenses/:id | ✅ | ✅ | |
| Cancel Expense | DELETE /api/expenses/:id | ✅ | ✅ | |
| **SUPPLIERS** |
| List Suppliers | GET /api/suppliers | ✅ | ✅ | Read access |
| View Supplier | GET /api/suppliers/:id | ✅ | ✅ | |
| Create Supplier | POST /api/suppliers | ✅ | ❌ | |
| Update Supplier | PUT /api/suppliers/:id | ✅ | ❌ | |
| Disable Supplier | PATCH /api/suppliers/:id/disable | ✅ | ❌ | |
| **CUSTOMERS** |
| List Customers | GET /api/customers | ✅ | ✅ | Read access |
| View Customer | GET /api/customers/:id | ✅ | ✅ | |
| Create Customer | POST /api/customers | ✅ | ❌ | |
| Update Customer | PUT /api/customers/:id | ✅ | ❌ | |
| Disable Customer | PATCH /api/customers/:id/disable | ✅ | ❌ | |
| **REPORTS** |
| Dashboard | GET /api/reports/dashboard | ✅ | ✅ | |
| Sales Reports | GET /api/reports/sales/* | ✅ | ✅ | |
| Purchase Reports | GET /api/reports/purchases/* | ✅ | ✅ | |
| Stock Reports | GET /api/reports/stock/current | ✅ | ✅ | |
| Stock Movement | GET /api/reports/stock/movement | ✅ | ❌ | Sensitive |
| Expense Reports | GET /api/reports/expenses/* | ✅ | ✅ | |
| Audit Activity | GET /api/reports/audit/* | ✅ | ❌ | Sensitive |

---

## Middleware Enforcement

### Authentication
- `authenticate` middleware required on ALL protected routes
- JWT token validation with expiry check
- User object attached to `req.user`

### Authorization
- `adminOnly` middleware for Admin-only routes
- `checkWarehouseAccess` middleware for warehouse-restricted operations
- Staff users auto-scoped to their assigned warehouse

---

## Verification Checklist

- [x] All routes use `authenticate` middleware
- [x] Admin-only routes use `adminOnly` middleware
- [x] Warehouse operations use `checkWarehouseAccess`
- [x] No route skips RBAC
- [x] No controller bypasses middleware

---

## Legend
- ✅ = Allowed
- ❌ = Denied
