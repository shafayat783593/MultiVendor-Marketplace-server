import { ReturnStatus } from "@prisma/client";
import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import { RETURN_WINDOW_DAYS } from "../../config/constants.js";
import type { IReturnRequestPayload, IReturnRequestStatusUpdate, IReturnRequestQuery } from "./return-requests.interface.js";

// Allowed status transitions for return requests
const ALLOWED_TRANSITIONS: Record<ReturnStatus, ReturnStatus[]> = {
  [ReturnStatus.REQUESTED]: [ReturnStatus.APPROVED, ReturnStatus.REJECTED],
  [ReturnStatus.APPROVED]: [ReturnStatus.RECEIVED, ReturnStatus.COMPLETED, ReturnStatus.REJECTED],
  [ReturnStatus.RECEIVED]: [ReturnStatus.COMPLETED, ReturnStatus.REJECTED],
  [ReturnStatus.REJECTED]: [],
  [ReturnStatus.COMPLETED]: [],
};

const isValidTransition = (from: ReturnStatus, to: ReturnStatus): boolean => {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
};

const listReturnRequests = async (query: IReturnRequestQuery, userId?: string, userRole?: string) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.status) where.status = query.status;

  if (userRole && userRole !== "ADMIN" && userRole !== "SUPER_ADMIN") {
    if (userRole === "VENDOR") where.sellerOrder = { seller: { userId } };
    else where.customerId = userId;
  }

  const [requests, total] = await prisma.$transaction([
    prisma.returnRequest.findMany({
      where,
      skip,
      take: limit,
      include: {
        sellerOrder: { include: { seller: true, order: true } },
        orderItem: { include: { product: true } },
        customer: true,
        history: { include: { actorUser: true, actorSeller: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.returnRequest.count({ where }),
  ]);

  return {
    data: requests,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const createReturnRequest = async (customerId: string, payload: IReturnRequestPayload) => {
  const orderItem = await prisma.orderItem.findUnique({
    where: { id: payload.orderItemId },
    include: { sellerOrder: { include: { order: true } } },
  });

  if (!orderItem) throw new AppError(404, "Order item not found");
  if (orderItem.sellerOrder.order.customerId !== customerId) {
    throw new AppError(403, "Not authorized to return this item");
  }

  if (orderItem.sellerOrderId !== payload.sellerOrderId || payload.quantity > orderItem.quantity) {
    throw new AppError(400, "Invalid item or quantity");
  }
  const existing = await prisma.returnRequest.findFirst({
    where: { orderItemId: payload.orderItemId },
  });
  if (existing) throw new AppError(409, "Return request already exists for this item");

  // 7-day post-delivery check: return must be within 7 days of delivery
  const sellerOrder = await prisma.sellerOrder.findUnique({
    where: { id: payload.sellerOrderId },
  });
  if (!sellerOrder) throw new AppError(404, "Seller order not found");
  if (sellerOrder.status !== "DELIVERED") {
    throw new AppError(400, "Return can only be requested for delivered orders");
  }
  if (!sellerOrder.deliveredAt) {
    throw new AppError(400, "Order has no delivery timestamp");
  }

  const deliveryDate = new Date(sellerOrder.deliveredAt);
  const now = new Date();
  const daysSinceDelivery = (now.getTime() - deliveryDate.getTime()) / (1000 * 60 * 60 * 24);
  if (daysSinceDelivery > RETURN_WINDOW_DAYS) {
    throw new AppError(
      400,
      `Return window expired. Returns must be requested within ${RETURN_WINDOW_DAYS} days of delivery.`,
    );
  }

  return prisma.returnRequest.create({
    data: {
      sellerOrderId: payload.sellerOrderId,
      orderItemId: payload.orderItemId,
      customerId,
      quantity: payload.quantity,
      reason: payload.reason,
      status: ReturnStatus.REQUESTED,
    },
    include: { sellerOrder: true, orderItem: true, customer: true },
  });
};

const updateReturnRequestStatus = async (
  id: string,
  payload: IReturnRequestStatusUpdate,
  actorUserId?: string,
  actorSellerId?: string,
) => {
  const request = await prisma.returnRequest.findUnique({ where: { id } });
  if (!request) throw new AppError(404, "Return request not found");

  const newStatus = payload.status as ReturnStatus;
  if (!isValidTransition(request.status, newStatus)) {
    throw new AppError(
      400,
      `Invalid status transition: ${request.status} -> ${newStatus}`,
    );
  }

  const updateData: any = {
    status: newStatus,
    resolvedAt: newStatus === "COMPLETED" || newStatus === "REJECTED" ? new Date() : null,
  };
  if (payload.isResellable !== undefined) {
    updateData.isResellable = payload.isResellable;
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.returnRequest.update({
      where: { id },
      data: updateData,
      include: { history: true },
    });

    await tx.returnStatusHistory.create({
      data: {
        returnRequestId: id,
        actorUserId: actorUserId ?? null,
        actorSellerId: actorSellerId ?? null,
        fromStatus: request.status,
        toStatus: newStatus,
        note: payload.note ?? null,
      },
    });

    // Restock via StockMovement only when COMPLETED AND resellable
    if (newStatus === ReturnStatus.COMPLETED && updated.isResellable === true) {
      const orderItem = await tx.orderItem.findUnique({
        where: { id: request.orderItemId },
        include: { product: true },
      });

      if (orderItem) {
        // Increase physical quantity (restock)
        await tx.inventory.update({
          where: { productId: orderItem.productId },
          data: { physicalQuantity: { increment: updated.quantity } },
        });

        await tx.stockMovement.create({
          data: {
            productId: orderItem.productId,
            actorId: actorUserId ?? null,
            type: "RETURN_RESTOCK",
            quantityDelta: updated.quantity,
            reason: `Return restocked: return request ${id}`,
            referenceType: "ReturnRequest",
            referenceId: id,
          },
        });
      }
    }

    return updated;
  });
};

export const ReturnRequestService = {
  listReturnRequests,
  createReturnRequest,
  updateReturnRequestStatus,
};
