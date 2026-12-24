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

  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const updated = await tx.sellerOrder.update({
      where: { id },
      data: { status: payload.status as SellerOrderStatus },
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

    if (payload.status === "DELIVERED") {
      for (const item of updated.items) {
        await tx.inventory.update({
          where: { productId: item.productId },
          data: { reservedQuantity: { decrement: item.quantity } },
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

    return updated;
  });
};

export const SellerOrderService = {
  listSellerOrders,
  getSellerOrderById,
  updateSellerOrderStatus,
};
