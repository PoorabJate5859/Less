# API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication
All protected endpoints require JWT token in Authorization header:
```
Authorization: Bearer <token>
```

---

## Authentication APIs

### POST /auth/login
Login with username and password.

**Request:**
```json
{
  "username": "admin",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "_id": "...",
      "username": "admin",
      "fullName": "System Admin",
      "role": "admin",
      "warehouseId": null
    }
  }
}
```

### POST /auth/logout
Logout (client should discard token).

### GET /auth/me
Get current user profile.

### POST /auth/change-password
Change password.

**Request:**
```json
{
  "currentPassword": "old123",
  "newPassword": "new123"
}
```

---

## User Management (Admin Only)

### GET /users
List all users.

### POST /users
Create new user.

**Request:**
```json
{
  "username": "staff3",
  "password": "pass123",
  "fullName": "Staff User 3",
  "role": "staff",
  "warehouseId": "..."
}
```

### GET /users/:id
Get user details.

### PUT /users/:id
Update user.

### DELETE /users/:id
Deactivate user.

### POST /users/:id/reset-password
Reset user password.

---

## Categories

### GET /categories
List categories.

**Query Params:**
- `includeInactive` (boolean): Include disabled categories

### POST /categories (Admin)
Create category.

**Request:**
```json
{
  "categoryName": "Accessories",
  "description": "Belts, caps, and more"
}
```

### GET /categories/:id
Get category details.

### PUT /categories/:id (Admin)
Update category.

### PATCH /categories/:id/disable (Admin)
Disable category.

### PATCH /categories/:id/enable (Admin)
Enable category.

---

## Products

### GET /products
List products.

**Query Params:**
- `categoryId` (ObjectId): Filter by category
- `search` (string): Search by name or code
- `includeInactive` (boolean): Include disabled products
- `limit` (number): Pagination limit
- `skip` (number): Pagination offset

### GET /products/:id
Get product with colors.

### POST /products (Admin)
Create product.

**Request:**
```json
{
  "itemCode": "TS003",
  "itemName": "Polo T-Shirt",
  "categoryId": "...",
  "basePrice": 799,
  "costPrice": 400,
  "hsnCode": "6109",
  "unit": "pcs"
}
```

### PUT /products/:id (Admin)
Update product (`itemCode` is immutable).

### PATCH /products/:id/disable (Admin)
Disable product.

### PATCH /products/:id/enable (Admin)
Enable product.

---

## Colors

### GET /products/:productId/colors
List colors for a product.

### GET /colors/:id
Get color details with barcode reference.

### POST /products/:productId/colors (Admin)
Create color (generates barcode automatically).

**Request:**
```json
{
  "colorName": "Red",
  "colorCode": "#FF0000",
  "priceModifier": 50
}
```

### PUT /colors/:id (Admin)
Update color (barcode is immutable).

### PATCH /colors/:id/disable (Admin)
Disable color.

### PATCH /colors/:id/enable (Admin)
Enable color.

---

## Barcodes

### GET /barcodes (Admin)
List all barcodes (diagnostics).

### GET /barcodes/lookup/:barcodeId
Get barcode metadata.

**Note:** `barcodeValue` is NEVER exposed.

### GET /barcodes/by-color/:colorId
Get barcode for a color.

### GET /barcodes/scan/:barcodeValue
Scan barcode for billing lookup.

**Response:**
```json
{
  "success": true,
  "data": {
    "barcodeId": "...",
    "colorId": "...",
    "colorName": "Black",
    "itemId": "...",
    "itemCode": "TS001",
    "itemName": "Round Neck Basic Tee",
    "basePrice": 499,
    "priceModifier": 0,
    "finalPrice": 499
  }
}
```

### POST /barcodes/:barcodeId/print
Record print action (increments printCount).

---

## Stock

### GET /stock/by-barcode/:barcodeId
Get current stock for a barcode.

**Query Params:**
- `warehouseId` (ObjectId): Specific warehouse

### GET /stock/by-product/:productId
Get stock summary for all colors of a product.

### GET /stock/ledger
Get stock ledger entries.

**Query Params:**
- `barcodeId`, `warehouseId`, `transactionType`
- `startDate`, `endDate`
- `limit`, `skip`

### GET /stock/low-stock
Get low stock items.

**Query Params:**
- `threshold` (number): Stock threshold (default: 10)
- `warehouseId` (ObjectId): Filter by warehouse

### POST /stock/adjustment (Admin)
Manual stock adjustment.

**Request:**
```json
{
  "barcodeId": "...",
  "warehouseId": "...",
  "newQuantity": 50,
  "reason": "Physical count correction"
}
```

---

## Sales

### GET /sales
List sales invoices.

**Query Params:**
- `warehouseId`, `customerId`, `status`
- `startDate`, `endDate`
- `limit`, `skip`

### GET /sales/:id
Get invoice with items.

### GET /sales/:id/returnable-items
Get items that can be returned.

### POST /sales
Create sales invoice.

**Request:**
```json
{
  "warehouseId": "...",
  "customerId": "...",
  "customerName": "John Doe",
  "items": [
    {
      "barcodeId": "...",
      "quantity": 2,
      "unitPrice": 499,
      "discountPercent": 0
    }
  ],
  "discountAmount": 0,
  "taxAmount": 0,
  "paymentMethod": "CASH",
  "paymentStatus": "PAID"
}
```

### PUT /sales/:id
Update invoice (requires `updateStock` flag).

**Request:**
```json
{
  "updateStock": true,
  "customerName": "Updated Name"
}
```

### DELETE /sales/:id
Cancel invoice (requires `updateStock` flag).

### POST /sales/:id/print
Get print payload.

---

## Purchases

Similar structure to Sales:
- GET /purchases
- GET /purchases/:id
- POST /purchases
- PUT /purchases/:id
- DELETE /purchases/:id
- POST /purchases/:id/print

---

## Sales Returns

### GET /sales-returns
List sales returns.

### GET /sales-returns/:id
Get sales return details.

### GET /sales-returns/by-invoice/:invoiceId
Get all returns for an invoice.

### POST /sales-returns
Create sales return.

**Request:**
```json
{
  "originalInvoiceId": "...",
  "warehouseId": "...",
  "updateStock": true,
  "items": [
    {
      "barcodeId": "...",
      "returnQty": 1,
      "returnPrice": 499
    }
  ],
  "remarks": "Customer returned"
}
```

### POST /sales-returns/:id/print
Get print payload.

---

## Purchase Returns

Similar structure to Sales Returns.

---

## Expenses

### GET /expenses
List expenses.

### GET /expenses/summary
Get expense summary by category.

### GET /expenses/:id
Get expense details.

### POST /expenses
Create expense.

**Request:**
```json
{
  "expenseCategory": "Utilities",
  "description": "Electricity bill",
  "amount": 5000,
  "paymentMethod": "BANK"
}
```

### PUT /expenses/:id
Update expense.

### DELETE /expenses/:id
Cancel expense.

### POST /expenses/:id/print
Get print payload.

---

## Suppliers

### GET /suppliers
List suppliers.

### GET /suppliers/:id
Get supplier details.

### GET /suppliers/:id/purchases
Get supplier purchase history.

### GET /suppliers/:id/dues
Get supplier due amount (derived).

### POST /suppliers (Admin)
Create supplier.

### PUT /suppliers/:id (Admin)
Update supplier.

### PATCH /suppliers/:id/disable (Admin)
Disable supplier.

---

## Customers

Similar structure to Suppliers:
- GET /customers
- GET /customers/:id
- GET /customers/:id/sales
- GET /customers/:id/dues
- POST /customers (Admin)
- PUT /customers/:id (Admin)
- PATCH /customers/:id/disable (Admin)

---

## Reports

### GET /reports/dashboard
Dashboard summary (today's sales, month sales, low stock count).

### Sales Reports
- GET /reports/sales/daily
- GET /reports/sales/range
- GET /reports/sales/by-product
- GET /reports/sales/by-color
- GET /reports/sales/by-customer

### Purchase Reports
- GET /reports/purchases/range
- GET /reports/purchases/by-supplier

### Stock Reports
- GET /reports/stock/current
- GET /reports/stock/movement (Admin)
- GET /reports/stock/warehouse-summary

### Expense Reports
- GET /reports/expenses/summary

### Audit Reports (Admin)
- GET /reports/audit/activity
- GET /reports/audit/actions

---

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "quantity", "message": "Quantity must be at least 1" }]
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Access denied. No token provided."
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "Access denied. Insufficient permissions."
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Product not found"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Internal server error"
}
```

---

## Notes

1. **barcodeValue** is NEVER exposed in any response
2. All mutations require appropriate role (Admin for master data)
3. Staff users are restricted to their assigned warehouse
4. Returns create NEW records, never modify originals
5. Stock is derived from StockLedger, never stored directly
