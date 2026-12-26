import { Prisma } from "@prisma/client";
import { OrderStatus, PaymentStatus, PaymentMethod } from "@prisma/client";
import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import { deliveryFeeFor } from "../../config/constants.js";
import type { IOrderPayload, IOrderQuery } from "./orders.interface.js";

const generateOrderNumber = () => {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `ORD-${ts}-${rand}`;
};

// Helper to convert Prisma Decimal to string safely
const decimalToString = (val: any): string => {
  if (val === null || val === undefined) return "0";
  return typeof val === "object" && val.toString !== undefined ? val.toString() : String(val);
};

const listOrders = async (query: IOrderQuery, userId?: string, userRole?: string) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.status) where.status = query.status;
  if (query.paymentStatus) where.paymentStatus = query.paymentStatus;

  if (userRole && userRole !== "ADMIN" && userRole !== "SUPER_ADMIN") {
    where.customerId = userId;
  }

  const [orders, total] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      include: {
        customer: true,
        sellerOrders: { include: { seller: true, items: true, shipment: true } },
        payments: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    data: orders,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getOrderById = async (id: string, userId?: string, userRole?: string) => {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: true,
      sellerOrders: {
        include: {
          seller: true,
          items: { include: { product: true } },
          shipment: true,
          statusHistory: true,
          returnRequests: true,
        },
      },
      payments: true,
    },
  });

  if (!order) throw new AppError(404, "Order not found");

  if (
    userRole &&
    userRole !== "ADMIN" &&
    userRole !== "SUPER_ADMIN" &&
    order.customerId !== userId
  ) {
    throw new AppError(403, "You can only view your own orders");
  }

  return order;
};

const createOrder = async (customerId: string, payload: IOrderPayload) => {
  // "Buy now" orders only the product that was sent. A normal checkout orders the cart.
  const isBuyNow = Boolean(payload.items?.length);
  const cart = isBuyNow
    ? null
    : await prisma.cart.findUnique({
        where: { userId: customerId },
        include: { items: true },
      });
  const requested = payload.items ?? cart?.items ?? [];

  if (requested.length === 0) {
    throw new AppError(400, "Cart is empty");
  }

  // Read the products from the database. Prices from the browser are never used.
  const products = await prisma.product.findMany({
    where: { id: { in: requested.map((item) => item.productId) } },
    include: { inventory: true, seller: true },
  });
  const lines = requested.map((item) => {
    const product = products.find((p) => p.id === item.productId);
    if (!product) throw new AppError(404, "Product not found");
    return { productId: item.productId, quantity: item.quantity, product };
  });

  // Group items by seller (server-side, never trust client-supplied grouping)
  const sellerItemsMap = new Map<string, { productId: string; quantity: number; product: any }[]>();
  for (const item of lines) {
    const sellerId = item.product.sellerId;
    if (!sellerItemsMap.has(sellerId)) {
      sellerItemsMap.set(sellerId, []);
    }
    sellerItemsMap.get(sellerId)!.push({
      productId: item.productId,
      quantity: item.quantity,
      product: item.product,
    });
  }

  // All DB writes (stock reservation, order creation) happen inside one transaction.
  // External payment gateway calls MUST happen OUTSIDE this transaction.
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const order = await tx.order.create({
      data: {
        customerId,
        orderNumber: generateOrderNumber(),
        paymentMethod: payload.paymentMethod as PaymentMethod,
        shippingName: payload.shipping.name,
        shippingPhone: payload.shipping.phone,
        shippingDistrict: payload.shipping.district,
        shippingUpazila: payload.shipping.upazila,
        // one readable line, used by dashboards and payment gateways
        shippingAddress: `${payload.shipping.address}, ${payload.shipping.upazila}, ${payload.shipping.district}`,
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING,
        subtotalBdt: "0",
        shippingTotalBdt: "0",
        totalBdt: "0",
      },
    });

    let subtotal = 0;
    let shippingTotal = 0;

    for (const [sellerId, items] of sellerItemsMap) {
      let sellerSubtotal = 0;

      for (const item of items) {
        // Re-verify inventory inside transaction to prevent race conditions
        const inventory = await tx.inventory.findUnique({ where: { productId: item.productId } });
        if (!inventory) {
          throw new AppError(400, `Inventory not found for product ${item.product.name}`);
        }
        if (item.product.status !== "ACTIVE" || item.product.seller.status !== "APPROVED") {
          throw new AppError(400, `${item.product.name} is no longer available`);
        }

        // Server-side price snapshot: read price from DB, never trust client-supplied price
        const unitPrice = Number(decimalToString(item.product.priceBdt));
        const lineTotal = unitPrice * item.quantity;
        sellerSubtotal += lineTotal;

        // Reserve stock
        // the update locks the row, so concurrent checkouts cannot oversell
        const reserved = await tx.inventory
          .update({
            where: { productId: item.productId },
            data: { reservedQuantity: { increment: item.quantity } },
          })
          .catch(() => {
            // the database check constraint rejects overselling
            throw new AppError(400, `Insufficient stock for ${item.product.name}`);
          });
        if (reserved.reservedQuantity > reserved.physicalQuantity) {
          throw new AppError(400, `Insufficient stock for ${item.product.name}`);
        }

        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            actorId: customerId,
            type: "ORDER_RESERVE",
            quantityDelta: -item.quantity,
            reason: `Order reserved for order ${order.id}`,
            referenceType: "Order",
            referenceId: order.id,
          },
        });
      }

      const shippingFee = deliveryFeeFor(payload.shipping.district);
      shippingTotal += shippingFee;
      subtotal += sellerSubtotal;

      const sellerOrder = await tx.sellerOrder.create({
        data: {
          orderId: order.id,
          sellerId,
          subtotalBdt: String(sellerSubtotal),
          shippingFeeBdt: String(shippingFee),
          totalBdt: String(sellerSubtotal + shippingFee),
          status: "PENDING",
        },
      });

      for (const item of items) {
        const unitPrice = Number(decimalToString(item.product.priceBdt));
        const lineTotal = unitPrice * item.quantity;

        await tx.orderItem.create({
          data: {
            sellerOrderId: sellerOrder.id,
            productId: item.productId,
            productNameSnapshot: item.product.name,
            skuSnapshot: item.product.sku,
            unitPriceBdt: item.product.priceBdt,
            quantity: item.quantity,
            lineTotalBdt: String(lineTotal),
          },
        });
      }
    }

    const total = subtotal + shippingTotal;

    await tx.order.update({
      where: { id: order.id },
      data: {
        subtotalBdt: String(subtotal),
        shippingTotalBdt: String(shippingTotal),
        totalBdt: String(total),
      },
    });

    // Buy now leaves the cart as it was
    if (cart) {
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    }

    return tx.order.findUnique({
      where: { id: order.id },
      include: {
        customer: true,
        sellerOrders: { include: { seller: true, items: true } },
        payments: true,
      },
    });
  });
};

const cancelOrder = async (id: string, customerId: string) => {
  const order = await prisma.order.findUnique({
    where: { id },
    include: { sellerOrders: { include: { items: { include: { product: true } } } } },
  });

  if (!order) throw new AppError(404, "Order not found");
  if (order.customerId !== customerId) throw new AppError(403, "Not authorized");
  if (
    order.status !== "PENDING" ||
    order.sellerOrders.some((s) => !["PENDING", "CONFIRMED"].includes(s.status))
  )
    throw new AppError(400, "Only pending orders can be cancelled");

  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    for (const sellerOrder of order.sellerOrders) {
      for (const item of sellerOrder.items) {
        await tx.inventory.update({
          where: { productId: item.productId },
          data: { reservedQuantity: { decrement: item.quantity } },
        });

        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            actorId: customerId,
            type: "ORDER_RELEASE",
            quantityDelta: item.quantity,
            reason: `Order cancelled: ${order.id}`,
            referenceType: "Order",
            referenceId: order.id,
          },
        });
      }

      await tx.sellerOrder.update({
        where: { id: sellerOrder.id },
        data: { status: "CANCELLED" },
      });
    }

    if (order.paymentStatus === "PAID") {
      await tx.auditLog.create({
        data: {
          actorId: customerId,
          action: "PAYMENT_NEEDS_REFUND",
          entityType: "Order",
          entityId: id,
        },
      });
    }

    return tx.order.update({
      where: { id },
      data: { status: OrderStatus.CANCELLED },
    });
  });
};

export const OrderService = {
  listOrders,
  getOrderById,
  createOrder,
  cancelOrder,
};
