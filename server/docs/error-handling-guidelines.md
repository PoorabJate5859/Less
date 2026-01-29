# Error Handling Guidelines

## Overview
This document defines error handling standards for consistent, user-friendly, and secure error responses.

---

## Error Response Format

### Standard Structure
```json
{
  "success": false,
  "message": "Human-readable error message",
  "errors": [
    {
      "field": "fieldName",
      "message": "Field-specific error"
    }
  ]
}
```

---

## Error Categories

### 1. Validation Errors (400)

**When:** Request body fails validation

**Response:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "quantity", "message": "Quantity must be at least 1" },
    { "field": "barcodeId", "message": "Barcode ID is required" }
  ]
}
```

**Implementation:** `validation.middleware.js`

---

### 2. Authentication Errors (401)

**When:** Missing or invalid token

**Responses:**
| Scenario | Message |
|----------|---------|
| No token | "Access denied. No token provided." |
| Invalid token | "Invalid token." |
| Expired token | "Token expired." |
| User not found | "Invalid token. User not found." |
| Deactivated | "Account is deactivated." |

**Implementation:** `auth.middleware.js`

---

### 3. Authorization Errors (403)

**When:** User lacks permission

**Responses:**
| Scenario | Message |
|----------|---------|
| Role denied | "Access denied. Insufficient permissions." |
| Wrong warehouse | "Access denied. Cannot access other warehouses." |
| No warehouse assigned | "No warehouse assigned to user." |

**Implementation:** `role.middleware.js`

---

### 4. Not Found Errors (404)

**When:** Resource doesn't exist

**Response:**
```json
{
  "success": false,
  "message": "Product not found"
}
```

**Standard messages:**
- "Product not found"
- "Invoice not found"
- "Barcode not found"
- "User not found"
- "Warehouse not found"

---

### 5. Business Logic Errors (400)

**When:** Operation violates business rules

**Examples:**

| Scenario | Message |
|----------|---------|
| Insufficient stock | "Insufficient stock. Available: 3, Requested: 5" |
| Return qty exceeded | "Return quantity exceeds available. Max: 2" |
| Invoice has returns | "Cannot modify invoice with existing returns" |
| Duplicate entry | "Color with this name already exists for this product" |
| Cancelled record | "Cannot modify cancelled expense" |

---

### 6. Duplicate Key Errors (400)

**When:** MongoDB unique constraint violated

**Response:**
```json
{
  "success": false,
  "message": "username already exists"
}
```

**Implementation:** Global error handler detects `error.code === 11000`

---

### 7. Server Errors (500)

**When:** Unexpected error

**Response:**
```json
{
  "success": false,
  "message": "Internal server error"
}
```

**NEVER expose:**
- Stack traces
- MongoDB error codes
- Internal field names
- Database connection strings

---

## Global Error Handler

Location: `server.js`

```javascript
app.use((err, req, res, next) => {
  console.error('Error:', err);

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: Object.values(err.errors).map(e => ({
        field: e.path,
        message: e.message
      }))
    });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(400).json({
      success: false,
      message: `${field} already exists`
    });
  }

  // Default error
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error'
  });
});
```

---

## Controller Error Pattern

```javascript
const someController = async (req, res, next) => {
  try {
    // Business logic
    
    // Success response
    res.json({
      success: true,
      message: 'Operation completed',
      data: result
    });
  } catch (error) {
    // Pass to global error handler
    next(error);
  }
};
```

---

## Error Message Guidelines

### DO ✅
- Use plain English
- Include actionable guidance
- Specify limits/constraints
- Be specific about the problem

### DON'T ❌
- Expose technical details
- Show stack traces
- Reveal database structure
- Use error codes without messages

---

## Verification Checklist

- [x] validation.middleware.js returns structured errors
- [x] Global error handler catches all errors
- [x] No stack traces in production
- [x] No MongoDB internals exposed
- [x] All controllers use try/catch + next(error)
- [x] User-friendly messages throughout

---

## Error Code Reference (Internal)

| Code | HTTP Status | Category |
|------|:-----------:|----------|
| E001 | 400 | Validation failed |
| E002 | 401 | Authentication required |
| E003 | 403 | Permission denied |
| E004 | 404 | Resource not found |
| E005 | 400 | Business rule violation |
| E006 | 400 | Duplicate entry |
| E007 | 500 | Server error |

**Note:** These codes are for internal logging only, not exposed to clients.
