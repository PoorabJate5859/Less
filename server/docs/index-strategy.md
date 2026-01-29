# MongoDB Index Strategy

## Overview
This document defines the indexing strategy for optimal query performance and data integrity.

---

## Index Definitions by Collection

### 1. Users Collection

| Index | Fields | Type | Purpose |
|-------|--------|------|---------|
| username_unique | `{ username: 1 }` | Unique | Login lookup, prevent duplicates |
| role_active | `{ role: 1, isActive: 1 }` | Compound | Filter users by role |

```javascript
// Defined in user.model.js
username: { unique: true }
```

**Status:** ✅ DEFINED

---

### 2. Categories Collection

| Index | Fields | Type | Purpose |
|-------|--------|------|---------|
| categoryName | `{ categoryName: 1 }` | Standard | Alphabetical listing |
| isActive | `{ isActive: 1 }` | Standard | Filter active only |

**Status:** ✅ DEFINED

---

### 3. Items (Products) Collection

| Index | Fields | Type | Purpose |
|-------|--------|------|---------|
| itemCode_unique | `{ itemCode: 1 }` | Unique | Prevent duplicate codes |
| categoryId | `{ categoryId: 1 }` | Standard | Filter by category |
| itemName | `{ itemName: 1 }` | Standard | Search/sort |
| isActive | `{ isActive: 1 }` | Standard | Filter active only |

```javascript
// Defined in item.model.js
itemCode: { unique: true }
```

**Status:** ✅ DEFINED

---

### 4. Colors Collection

| Index | Fields | Type | Purpose |
|-------|--------|------|---------|
| itemId_colorName_unique | `{ itemId: 1, colorName: 1 }` | Unique Compound | Prevent duplicate colors per product |
| itemId | `{ itemId: 1 }` | Standard | List colors for product |

```javascript
// Defined in color.model.js
colorSchema.index({ itemId: 1, colorName: 1 }, { unique: true });
```

**Status:** ✅ DEFINED

---

### 5. Barcodes Collection

| Index | Fields | Type | Purpose |
|-------|--------|------|---------|
| colorId_unique | `{ colorId: 1 }` | Unique | 1:1 mapping enforced |
| barcodeValue_unique | `{ barcodeValue: 1 }` | Unique | Scan lookup |

```javascript
// Defined in barcode.model.js
colorId: { unique: true }
barcodeValue: { unique: true }
```

**Status:** ✅ DEFINED

---

### 6. StockLedger Collection (CRITICAL)

| Index | Fields | Type | Purpose |
|-------|--------|------|---------|
| barcode_warehouse_time | `{ barcodeId: 1, warehouseId: 1, createdAt: -1 }` | Compound | Stock balance queries |
| transactionType | `{ transactionType: 1 }` | Standard | Filter by type |
| referenceId | `{ referenceId: 1 }` | Standard | Trace to source document |
| createdAt | `{ createdAt: -1 }` | Standard | Recent entries |

```javascript
// Defined in stockLedger.model.js
stockLedgerSchema.index({ barcodeId: 1, warehouseId: 1, createdAt: -1 });
stockLedgerSchema.index({ transactionType: 1 });
stockLedgerSchema.index({ referenceId: 1 });
```

**Status:** ✅ DEFINED

---

### 7. Invoices Collection

| Index | Fields | Type | Purpose |
|-------|--------|------|---------|
| invoiceNumber_unique | `{ invoiceNumber: 1 }` | Unique | Prevent duplicates |
| warehouseId_date | `{ warehouseId: 1, invoiceDate: -1 }` | Compound | Warehouse sales list |
| customerId | `{ customerId: 1 }` | Standard | Customer history |
| status | `{ status: 1 }` | Standard | Filter active/cancelled |

```javascript
// Defined in invoice.model.js
invoiceNumber: { unique: true }
invoiceSchema.index({ warehouseId: 1, invoiceDate: -1 });
```

**Status:** ✅ DEFINED

---

### 8. InvoiceItems Collection

| Index | Fields | Type | Purpose |
|-------|--------|------|---------|
| invoiceId | `{ invoiceId: 1 }` | Standard | Get items for invoice |
| barcodeId | `{ barcodeId: 1 }` | Standard | Product sales history |

```javascript
// Defined in invoiceItem.model.js
invoiceItemSchema.index({ invoiceId: 1 });
invoiceItemSchema.index({ barcodeId: 1 });
```

**Status:** ✅ DEFINED

---

### 9. PurchaseBills Collection

| Index | Fields | Type | Purpose |
|-------|--------|------|---------|
| purchaseNumber_unique | `{ purchaseNumber: 1 }` | Unique | Prevent duplicates |
| warehouseId_date | `{ warehouseId: 1, purchaseDate: -1 }` | Compound | Warehouse purchases |
| supplierId | `{ supplierId: 1 }` | Standard | Supplier history |

**Status:** ✅ DEFINED

---

### 10. SalesReturn / PurchaseReturn Collections

| Index | Fields | Type | Purpose |
|-------|--------|------|---------|
| originalInvoiceId | `{ originalInvoiceId: 1 }` | Standard | Returns per invoice |
| salesReturnNumber_unique | `{ salesReturnNumber: 1 }` | Unique | Prevent duplicates |

**Status:** ✅ DEFINED

---

### 11. Warehouses Collection

| Index | Fields | Type | Purpose |
|-------|--------|------|---------|
| warehouseName | `{ warehouseName: 1 }` | Standard | Lookup |
| isActive | `{ isActive: 1 }` | Standard | Filter |

**Status:** ✅ DEFINED

---

### 12. Suppliers / Customers Collections

| Index | Fields | Type | Purpose |
|-------|--------|------|---------|
| name | `{ supplierName: 1 }` / `{ customerName: 1 }` | Standard | Search |
| phone | `{ phone: 1 }` | Standard | Lookup |
| isActive | `{ isActive: 1 }` | Standard | Filter |

**Status:** ✅ DEFINED

---

### 13. ActivityLogs Collection

| Index | Fields | Type | Purpose |
|-------|--------|------|---------|
| userId_createdAt | `{ userId: 1, createdAt: -1 }` | Compound | User activity history |
| action | `{ action: 1 }` | Standard | Filter by action |
| entityType_entityId | `{ entityType: 1, entityId: 1 }` | Compound | Entity audit trail |

**Status:** ✅ DEFINED

---

## Soft-Delete Behavior Verification

### Rule: Disabled Records Exclusion

| Context | Behavior | Verified |
|---------|----------|:--------:|
| Billing (Sales) | Only active products/colors shown | ✅ |
| Billing (Purchase) | Only active products/colors shown | ✅ |
| Dropdowns | isActive: true filter applied | ✅ |
| Barcode Scan | Returns inactive flag for warning | ✅ |
| Reports | Historical data includes all records | ✅ |
| Ledger | No filter on isActive | ✅ |

---

## Index Creation Script

```javascript
// Run in MongoDB shell or via migration
db.users.createIndex({ username: 1 }, { unique: true });
db.items.createIndex({ itemCode: 1 }, { unique: true });
db.colors.createIndex({ itemId: 1, colorName: 1 }, { unique: true });
db.barcodes.createIndex({ colorId: 1 }, { unique: true });
db.barcodes.createIndex({ barcodeValue: 1 }, { unique: true });
db.stockledgers.createIndex({ barcodeId: 1, warehouseId: 1, createdAt: -1 });
db.invoices.createIndex({ invoiceNumber: 1 }, { unique: true });
db.invoices.createIndex({ warehouseId: 1, invoiceDate: -1 });
db.purchasebills.createIndex({ purchaseNumber: 1 }, { unique: true });
db.activitylogs.createIndex({ userId: 1, createdAt: -1 });
```

---

## Summary

| Collection | Unique Indexes | Compound Indexes | Status |
|------------|:--------------:|:----------------:|:------:|
| Users | 1 | 0 | ✅ |
| Items | 1 | 0 | ✅ |
| Colors | 1 | 0 | ✅ |
| Barcodes | 2 | 0 | ✅ |
| StockLedger | 0 | 1 | ✅ |
| Invoices | 1 | 1 | ✅ |
| PurchaseBills | 1 | 1 | ✅ |
| ActivityLogs | 0 | 2 | ✅ |

**All required indexes are defined in models.**
