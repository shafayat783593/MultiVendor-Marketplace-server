# Multi-Vendor Marketplace API Contract

Base URL: `http://localhost:4000/api/v1`

## Seeded Credentials

| Role | Email | Password |
|------|-------|----------|
| SUPER_ADMIN | superadmin@marketplace.local | ChangeMe@123 |
| ADMIN | admin@marketplace.local | ChangeMe@123 |
| CUSTOMER | customer@marketplace.local | ChangeMe@123 |
| VENDOR | vendor1@marketplace.local | ChangeMe@123 |
| VENDOR | vendor2@marketplace.local | ChangeMe@123 |

All monetary values are in BDT (Bangladeshi Taka), Decimal(12,2).

---

## Authentication

### POST /auth/register
Register a new customer. Sets HttpOnly `accessToken` and `refreshToken` cookies.

**Request:**
```json
{
  "email": "customer@marketplace.local",
  "password": "ChangeMe@123",
  "fullName": "Demo Customer",
  "phone": "+8801700000003"
}
```

**Response (201):**
```json
{
  "success": true,
  "statusCode": 201,
  "message": "User registered successfully",
  "data": { "user": { "email": "..." } }
}
```

### POST /auth/login
Login. Sets HttpOnly cookies.

**Request:**
```json
{
  "email": "customer@marketplace.local",
  "password": "ChangeMe@123"
}
```

**Response (200):** Same shape as register.

### POST /auth/logout
Clear auth cookies. Requires authentication.

**Response (200):**
```json
{ "success": true, "statusCode": 200, "message": "Logged out successfully", "data": null }
```

### POST /auth/apply-seller
Customer applies to become a vendor. Requires `Role.CUSTOMER`.

**Request:**
```json
{
  "businessName": "Dhaka Tech Hub",
  "tradeLicenseNo": "TL-12345",
  "phone": "01700000010",
  "email": "vendor1@marketplace.local",
  "address": "Dhaka, Bangladesh"
}
```

### GET /auth/me
Get current user profile. Requires authentication.

---

## Sellers

### GET /sellers
List sellers (with pagination). Non-admin sees only their own profile.

**Query:** `page`, `limit`, `status`, `search`

### GET /sellers/:id
Get seller by ID.

### GET /sellers/my-profile
Get authenticated vendor's own profile. Requires `Role.VENDOR`.

### PATCH /sellers/my-profile
Update own seller profile. Requires `Role.VENDOR`.

**Request:**
```json
{
  "businessName": "Updated Business",
  "phone": "01700000010",
  "email": "vendor1@marketplace.local",
  "address": "Dhaka, Bangladesh"
}
```

### PATCH /sellers/:id/status
Approve/reject/suspend seller. Requires `Role.ADMIN` or `Role.SUPER_ADMIN`.

**Request:**
```json
{
  "status": "APPROVED",
  "rejectionReason": null
}
```

---

## Suppliers

### GET /suppliers
List supplier's own suppliers.

### GET /suppliers/:id
Get supplier by ID (owned by authenticated seller).

### POST /suppliers
Create supplier. Requires `Role.VENDOR`.

**Request:**
```json
{
  "businessName": "Dhaka Wholesale",
  "contactPerson": "Ops Manager",
  "phone": "01700000099",
  "email": "supplier@example.com",
  "address": "Motijheel, Dhaka"
}
```

### PATCH /suppliers/:id
Update supplier (owner only). Requires `Role.VENDOR`.

### PATCH /suppliers/:id/status
Update supplier status. Requires `Role.VENDOR`.

---

## Categories

### GET /categories
List categories (public, with pagination).

**Query:** `page`, `limit`, `isActive`, `search`

### GET /categories/:id
Get category by ID.

### POST /categories
Create category. Requires `Role.ADMIN` or `Role.SUPER_ADMIN`.

### PATCH /categories/:id
Update category. Requires `Role.ADMIN` or `Role.SUPER_ADMIN`.

### DELETE /categories/:id
Delete category. Requires `Role.ADMIN` or `Role.SUPER_ADMIN`.

---

## Products

### GET /products
List products (public, with pagination). Vendors see only their own.

**Query:** `page`, `limit`, `status`, `categoryId`, `sellerId`, `search`

### GET /products/:id
Get product by ID.

### POST /products
Create product. Requires `Role.VENDOR`.

**Request:**
```json
{
  "categoryId": "...",
  "supplierId": "...",
  "name": "USB-C GaN Charger 65W",
  "slug": "usb-c-gan-charger-65w",
  "description": "Fast charger for MVP testing",
  "sku": "SKU-TH-01",
  "priceBdt": "2450.00",
  "status": "ACTIVE"
}
```

### PATCH /products/:id
Update product (owner only). Requires `Role.VENDOR`.

### DELETE /products/:id
Delete product (owner only). Requires `Role.VENDOR`.

---

## Inventory

### GET /inventory
List inventory. Non-admin sees only their own products' inventory.

### GET /inventory/product/:productId
Get inventory for a product (owner check enforced).

### PATCH /inventory/:id
Update inventory (owner check enforced). Requires `Role.VENDOR` or admin.

### PATCH /inventory/:id/adjust-stock
Adjust physical stock delta. Requires `Role.VENDOR` or admin.

**Request:**
```json
{ "delta": 10 }
```

---

## Stock Movements

### GET /stock-movements
List stock movements with pagination.

**Query:** `page`, `limit`, `productId`, `type`

### POST /stock-movements
Create stock movement record. Requires authentication.

**Request:**
```json
{
  "productId": "...",
  "type": "ORDER_RESERVE",
  "quantityDelta": -5,
  "reason": "Order reserved",
  "referenceType": "Order",
  "referenceId": "..."
}
```

### GET /stock-movements/product/:productId
Get movements for a product.

---

## Cart

### GET /cart
Get user's cart with items.

### POST /cart/items
Add item to cart.

**Request:**
```json
{ "productId": "...", "quantity": 2 }
```

### PATCH /cart/items/:productId
Update cart item quantity.

**Request:**
```json
{ "quantity": 3 }
```

### DELETE /cart/items/:productId
Remove item from cart.

### DELETE /cart
Clear cart.

---

## Orders

### GET /orders
List orders. Customers see only their own.

### GET /orders/:id
Get order by ID (ownership enforced).

### POST /orders
Create order from cart. Requires `Role.CUSTOMER`.

**Request:**
```json
{
  "paymentMethod": "COD",
  "shippingAddress": "House 1, Road 1, Dhaka"
}
```

**Response includes parent Order + per-seller SellerOrder splitting + OrderItems with server-side price snapshots.**

### POST /orders/:id/cancel
Cancel pending order. Requires `Role.CUSTOMER`.

---

## Seller Orders

### GET /seller-orders
List seller's own sub-orders.

### GET /seller-orders/:id
Get seller order by ID (ownership enforced).

### PATCH /seller-orders/:id/status
Update seller order status. Requires `Role.VENDOR`.

**Request:**
```json
{ "status": "SHIPPED", "note": "Dispatched via courier" }
```

---

## Order Items

### GET /order-items
List order items (ownership enforced for non-admin).

### GET /order-items/:id
Get order item by ID.

---

## Order Status History

### GET /order-status-history
List status history for seller orders.

**Query:** `page`, `limit`, `sellerOrderId`

---

## Payments

### GET /payments
List payments (ownership enforced for non-admin).

### POST /payments
Create payment record.

**Request:**
```json
{
  "orderId": "...",
  "method": "ONLINE_GATEWAY",
  "amountBdt": "2510.00",
  "provider": "sslcommerz",
  "providerReference": "TXN-12345",
  "idempotencyKey": "unique-key-123"
}
```

### PATCH /payments/:id/status
Update payment status. Requires `Role.ADMIN` or `Role.SUPER_ADMIN`.

**Request:**
```json
{ "status": "PAID", "providerReference": "TXN-12345" }
```

### GET /payments/order/:orderId
Get payments for an order.

### POST /payments/expire-pending
Expire pending ONLINE_GATEWAY payments older than 30 minutes. Requires admin.

---

## Shipments

### GET /shipments
List shipments with pagination.

### POST /shipments
Create shipment. Requires `Role.VENDOR`.

**Request:**
```json
{
  "sellerOrderId": "...",
  "carrierName": "Paperfly",
  "trackingReference": "TRK-12345"
}
```

### PATCH /shipments/:id/status
Update shipment status. Requires `Role.VENDOR`.

---

## Return Requests

### GET /return-requests
List return requests (customers see their own, vendors see their seller orders).

### POST /return-requests
Create return request. Requires `Role.CUSTOMER`.

**Request:**
```json
{
  "sellerOrderId": "...",
  "orderItemId": "...",
  "quantity": 1,
  "reason": "Defective product"
}
```

**Constraints:**
- Order must be DELIVERED
- Must be within 7 days of delivery
- One return request per order item

### PATCH /return-requests/:id/status
Update return status. Requires `Role.VENDOR` (own returns only), `Role.ADMIN` or `Role.SUPER_ADMIN`.

**Allowed transitions:**
- REQUESTED → APPROVED / REJECTED
- APPROVED → RECEIVED / COMPLETED / REJECTED
- RECEIVED → COMPLETED / REJECTED

**Request:**
```json
{
  "status": "APPROVED",
  "note": "Approved for return",
  "isResellable": true
}
```

**Restocking:** When status = COMPLETED AND isResellable = true, stock is restocked via `StockMovement` (type: RETURN_RESTOCK).

---

## Return Status History

### GET /return-status-history
List return status history.

**Query:** `page`, `limit`, `returnRequestId`

---

## Webhook Events

### GET /webhook-events
List webhook events (admin only).

### POST /webhook-events
Create webhook event (idempotent by `eventId`). Requires admin.

**Request:**
```json
{
  "provider": "sslcommerz",
  "eventId": "evt_12345",
  "payloadHash": "sha256hash..."
}
```

### PATCH /webhook-events/:id/processed
Mark webhook as processed. Requires admin.

---

## Audit Logs

### GET /audit-logs
List audit logs (admin only).

**Query:** `page`, `limit`, `actorId`, `entityType`, `entityId`, `action`

### POST /audit-logs
Create audit log. Requires admin.

---

## Analytics

### GET /analytics/seller
Seller sales summary. Requires `Role.VENDOR`.

**Query:** `page`, `limit`, `startDate`, `endDate`

**Response:**
```json
{
  "totalOrders": 5,
  "totalSalesBdt": "12500.00",
  "totalShippingBdt": "300.00",
  "totalQuantity": 8,
  "orderStatusBreakdown": { "DELIVERED": 3, "SHIPPED": 2 },
  "recentOrders": [...]
}
```

### GET /analytics/admin
Admin platform summary. Requires `Role.ADMIN` or `Role.SUPER_ADMIN`.
Sales figures leave out cancelled and expired orders. `activeSellers` counts approved sellers.

---

## Site Settings

### GET /storefront/settings
Public contact details, or `null` until an admin saves them.

### PUT /storefront/settings
Requires `Role.ADMIN` or `Role.SUPER_ADMIN`. An empty value hides that detail.

**Request:**
```json
{ "supportEmail": "help@shop.com", "supportPhone": "01712345678", "address": "Dhaka" }
```

---

## Error Response Format

```json
{
  "success": false,
  "statusCode": 400,
  "name": "BadRequestError",
  "message": "Human readable error message",
  "error": null,
  "stack": null
}
```

## Security Notes

- All auth tokens are stored in HttpOnly, Secure (production), SameSite cookies.
- Protected routes derive `customerId`/`sellerId` from `req.user` (set by JWT verification), never from client-supplied IDs.
- Order prices are snapshotted server-side from the database at checkout time.
- Stock reservation happens inside a single Prisma transaction.
- External payment gateway calls are intentionally outside DB transactions.
- Webhook events are idempotent by `eventId` (duplicate webhooks return existing record).
- Pending ONLINE_GATEWAY payments expire after 30 minutes; COD payments never expire.
- Return restocking only occurs when status=COMPLETED and isResellable=true.