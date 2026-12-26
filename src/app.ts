import { UploadRoutes } from "./app/module/upload/upload.route.js";
import { AiRoutes } from "./app/module/ai/ai.route.js";
import { StorefrontRoutes } from "./app/module/storefront/storefront.route.js";
import { GatewayRoutes } from "./app/module/payments/gateway.route.js";
import { UserRoutes } from "./app/module/users/users.route.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Application, type Request, type Response } from "express";
import httpStatus from "http-status";
import config from "./app/config/index.js";

import { AuthRoutes } from "./app/module/auth/auth.route.js";
import { SellerRoutes } from "./app/module/sellers/sellers.route.js";
import { SupplierRoutes } from "./app/module/suppliers/suppliers.route.js";
import { CategoryRoutes } from "./app/module/categories/categories.route.js";
import { ProductRoutes } from "./app/module/products/products.route.js";
import { InventoryRoutes } from "./app/module/inventory/inventory.route.js";
import { StockMovementRoutes } from "./app/module/stock-movements/stock-movements.route.js";
import { CartRoutes } from "./app/module/cart/cart.route.js";
import { CartItemRoutes } from "./app/module/cart-items/cart-items.route.js";
import { OrderRoutes } from "./app/module/orders/orders.route.js";
import { SellerOrderRoutes } from "./app/module/seller-orders/seller-orders.route.js";
import { OrderItemRoutes } from "./app/module/order-items/order-items.route.js";
import { OrderStatusHistoryRoutes } from "./app/module/order-status-history/order-status-history.route.js";
import { PaymentRoutes } from "./app/module/payments/payments.route.js";
import { ShipmentRoutes } from "./app/module/shipments/shipments.route.js";
import { ReturnRequestRoutes } from "./app/module/return-requests/return-requests.route.js";
import { ReturnStatusHistoryRoutes } from "./app/module/return-status-history/return-status-history.route.js";
import { WebhookEventRoutes } from "./app/module/webhook-events/webhook-events.route.js";
import { AuditLogRoutes } from "./app/module/audit-logs/audit-logs.route.js";
import { AnalyticsRoutes } from "./app/module/analytics/analytics.route.js";
import { notFound } from "./app/middleware/notFound.js";
import { globalErrorHandler } from "./app/middleware/globalErrorHandler.js";

const app: Application = express();

app.use(
  cors({
    origin: config.frontend_url,
    credentials: true,
  }),
);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

app.get("/", async (_req: Request, res: Response) => {
  res.status(httpStatus.OK).json({
    success: true,
    message: "Welcome to Multi-Vendor Marketplace API",
    version: "1.0.0",
  });
});

app.get("/health", async (_req: Request, res: Response) => {
  res.status(httpStatus.OK).json({
    success: true,
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use(`/api/${config.api_version}/auth`, AuthRoutes);
app.use(`/api/${config.api_version}/sellers`, SellerRoutes);
app.use(`/api/${config.api_version}/suppliers`, SupplierRoutes);
app.use(`/api/${config.api_version}/categories`, CategoryRoutes);
app.use(`/api/${config.api_version}/products`, ProductRoutes);
app.use(`/api/${config.api_version}/inventory`, InventoryRoutes);
app.use(`/api/${config.api_version}/stock-movements`, StockMovementRoutes);
app.use(`/api/${config.api_version}/cart`, CartRoutes);
app.use(`/api/${config.api_version}/cart-items`, CartItemRoutes);
app.use(`/api/${config.api_version}/orders`, OrderRoutes);
app.use(`/api/${config.api_version}/seller-orders`, SellerOrderRoutes);
app.use(`/api/${config.api_version}/order-items`, OrderItemRoutes);
app.use(`/api/${config.api_version}/order-status-history`, OrderStatusHistoryRoutes);
app.use(`/api/${config.api_version}/payments`, PaymentRoutes);
app.use(`/api/${config.api_version}/shipments`, ShipmentRoutes);
app.use(`/api/${config.api_version}/return-requests`, ReturnRequestRoutes);
app.use(`/api/${config.api_version}/return-status-history`, ReturnStatusHistoryRoutes);
app.use(`/api/${config.api_version}/webhook-events`, WebhookEventRoutes);
app.use(`/api/${config.api_version}/audit-logs`, AuditLogRoutes);
app.use(`/api/${config.api_version}/analytics`, AnalyticsRoutes);

app.use(`/api/${config.api_version}/gateway`, GatewayRoutes);
app.use(`/api/${config.api_version}/users`, UserRoutes);
app.use(`/api/${config.api_version}/storefront`, StorefrontRoutes);
app.use(`/api/${config.api_version}/ai`, AiRoutes);
app.use(`/api/${config.api_version}/uploads`, UploadRoutes);
app.use(notFound);
app.use(globalErrorHandler);

export default app;
