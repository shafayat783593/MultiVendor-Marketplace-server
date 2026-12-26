import { Prisma } from "@prisma/client";
import { SellerOrderStatus } from "@prisma/client";
import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import type { ISellerOrderQuery, ISellerOrderStatusUpdate } from "./seller-orders.interface.js";

const listSellerOrders = async (query: ISellerOrderQuery, sellerId: string) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = { sellerId };
  if (query.status) where.status = query.status;

  const [orders, total] = await prisma.$transaction([
    prisma.sellerOrder.findMany({
      where,
      skip,
      take: limit,
      include: {
        order: { include: { customer: true } },
        items: { include: { product: true } },
        shipment: true,
        statusHistory: { include: { actorUser: true, actorSeller: true } },
        returnRequests: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.sellerOrder.count({ where }),
  ]);

  return {
    data: orders,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getSellerOrderById = async (id: string, sellerId: string) => {
  const order = await prisma.sellerOrder.findUnique({
    where: { id },
    include: {
      order: { include: { customer: true } },
      items: { include: { product: true } },
      shipment: true,
      statusHistory: { include: { actorUser: true, actorSeller: true } },
      returnRequests: true,
    },
  });

  if (!order) throw new AppError(404, "Seller order not found");
  if (order.sellerId !== sellerId) throw new AppError(403, "Not authorized");

  return order;
};

const updateSellerOrderStatus = async (
  id: string,
  sellerId: string,
  payload: ISellerOrderStatusUpdate,
  actorUserId?: string,
) => {
  const order = await prisma.sellerOrder.findUnique({ where: { id } });
  if (!order) throw new AppError(404, "Seller order not found");
  if (order.sellerId !== sellerId) throw new AppError(403, "Not authorized");

  const parent = await prisma.order.findUnique({ where: { id: order.orderId } });
  if (
    payload.status !== "CANCELLED" &&
    parent?.paymentMethod === "ONLINE_GATEWAY" &&
    parent.paymentStatus !== "PAID"
  ) {
    throw new AppError(400, "Payment has not been completed");
  }
  if (parent?.status === "EXPIRED") throw new AppError(400, "This order has expired");
  const NEXT: Record<string, string[]> = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["PROCESSING", "CANCELLED"],
    PROCESSING: ["SHIPPED", "CANCELLED"],
    SHIPPED: ["DELIVERED"],
  };
  if (!NEXT[order.status]?.includes(payload.status)) {
    throw new AppError(400, `Invalid status transition: ${order.status} -> ${payload.status}`);
  }
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const updated = await tx.sellerOrder.update({
      where: { id },
      data: {
        status: payload.status as SellerOrderStatus,
        ...(payload.status === "DELIVERED" ? { deliveredAt: new Date() } : {}),
      },
      include: { items: true, shipment: true },
    });

    await tx.orderStatusHistory.create({
      data: {
        sellerOrderId: id,
        actorUserId: actorUserId ?? null,
        fromStatus: order.status,
        toStatus: payload.status as SellerOrderStatus,
        note: payload.note ?? null,
      },
    });

    if (payload.status === "CANCELLED") {
      for (const item of updated.items) {
        await tx.inventory.update({
          where: { productId: item.productId },
          data: { reservedQuantity: { decrement: item.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            actorId: actorUserId ?? null,
            type: "ORDER_RELEASE",
            quantityDelta: item.quantity,
            reason: `Order cancelled: ${id}`,
            referenceType: "SellerOrder",
            referenceId: id,
          },
        });
      }
    }
    if (payload.status === "DELIVERED") {
      for (const item of updated.items) {
        await tx.inventory.update({
          where: { productId: item.productId },
          data: {
            reservedQuantity: { decrement: item.quantity },
            physicalQuantity: { decrement: item.quantity },
          },
        });

        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            actorId: actorUserId ?? null,
            type: "ORDER_DEDUCT",
            quantityDelta: -item.quantity,
            reason: `Order delivered: ${id}`,
            referenceType: "SellerOrder",
            referenceId: id,
          },
        });
      }
    }

    // BR-12: derive the parent order status from its seller orders
    const siblings = await tx.sellerOrder.findMany({
      where: { orderId: updated.orderId },
      select: { status: true },
    });
    const active = siblings.filter((o: { status: string }) => o.status !== "CANCELLED");
    const delivered = active.filter((o: { status: string }) => o.status === "DELIVERED").length;
    await tx.order.update({
      where: { id: updated.orderId },
      data: {
        status: !active.length
          ? "CANCELLED"
          : delivered === active.length
            ? "FULFILLED"
            : delivered
              ? "PARTIALLY_FULFILLED"
              : "PENDING",
      },
    });
    return updated;
  });
};

export const SellerOrderService = {
  listSellerOrders,
  getSellerOrderById,
  updateSellerOrderStatus,
};
