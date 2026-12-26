import { PaymentStatus, PaymentMethod, OrderStatus } from "@prisma/client";
import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import { PAYMENT_EXPIRY } from "../../config/constants.js";
import type { IPaymentPayload, IPaymentQuery } from "./payments.interface.js";

const listPayments = async (query: IPaymentQuery, userId?: string, userRole?: string) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.orderId) where.orderId = query.orderId;
  if (query.status) where.status = query.status;

  // Non-admin can only see payments for their own orders
  if (userRole && userRole !== "ADMIN" && userRole !== "SUPER_ADMIN" && userId) {
    where.order = { customerId: userId };
  }

  const [payments, total] = await prisma.$transaction([
    prisma.payment.findMany({
      where,
      skip,
      take: limit,
      include: { order: { include: { customer: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payment.count({ where }),
  ]);

  return {
    data: payments,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const createPayment = async (payload: IPaymentPayload) => {
  const order = await prisma.order.findUnique({ where: { id: payload.orderId } });
  if (!order) throw new AppError(404, "Order not found");

  // Atomic idempotency: use findUnique on unique idempotencyKey, then create.
  // Prisma guarantees uniqueness at DB level, so concurrent creates will fail
  // on the unique constraint rather than duplicate.
  if (payload.idempotencyKey) {
    const existing = await prisma.payment.findUnique({
      where: { idempotencyKey: payload.idempotencyKey },
    });
    if (existing) return existing;
  }

  return prisma.payment.create({
    data: {
      orderId: payload.orderId,
      method: payload.method as PaymentMethod,
      status: PaymentStatus.PENDING,
      amountBdt: payload.amountBdt,
      provider: payload.provider || null,
      providerReference: payload.providerReference || null,
      idempotencyKey: payload.idempotencyKey || null,
      // Set expiry for ONLINE_GATEWAY payments
      expiredAt:
        payload.method === PaymentMethod.ONLINE_GATEWAY
          ? new Date(Date.now() + PAYMENT_EXPIRY.ONLINE_MINUTES * 60 * 1000)
          : null,
    },
    include: { order: true },
  });
};

const updatePaymentStatus = async (
  id: string,
  status: PaymentStatus,
  providerReference?: string,
) => {
  const payment = await prisma.payment.findUnique({ where: { id } });
  if (!payment) throw new AppError(404, "Payment not found");

  const updateData: any = { status };
  if (providerReference) updateData.providerReference = providerReference;
  if (status === PaymentStatus.PAID) updateData.paidAt = new Date();
  if (status === PaymentStatus.EXPIRED) updateData.expiredAt = new Date();

  return prisma.payment.update({
    where: { id },
    data: updateData,
    include: { order: true },
  });
};

const getPaymentByOrder = async (orderId: string, userId?: string, userRole?: string) => {
  const where: any = { orderId };

  // Non-admin can only see payments for their own orders
  if (userRole && userRole !== "ADMIN" && userRole !== "SUPER_ADMIN" && userId) {
    where.order = { customerId: userId };
  }

  return prisma.payment.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });
};

/**
 * Releases stock held by unpaid online orders once the payment window closes.
 * Works from the order, so an order that never reached the gateway is released too,
 * and a retry does not get cancelled by an older attempt.
 */
const expirePendingOnlinePayments = async () => {
  const cutoff = new Date(Date.now() - PAYMENT_EXPIRY.ONLINE_MINUTES * 60 * 1000);
  const orders = await prisma.order.findMany({
    where: {
      paymentMethod: PaymentMethod.ONLINE_GATEWAY,
      status: OrderStatus.PENDING,
      paymentStatus: { not: PaymentStatus.PAID },
      createdAt: { lt: cutoff },
    },
    include: {
      sellerOrders: { where: { status: { not: "CANCELLED" } }, include: { items: true } },
    },
  });

  const expiredOrderIds: string[] = [];
  for (const order of orders) {
    await prisma.$transaction(async (tx) => {
      const claimed = await tx.order.updateMany({
        where: {
          id: order.id,
          status: OrderStatus.PENDING,
          paymentStatus: { not: PaymentStatus.PAID },
        },
        data: { status: OrderStatus.EXPIRED, paymentStatus: PaymentStatus.EXPIRED },
      });
      if (!claimed.count) return;
      await tx.payment.updateMany({
        where: { orderId: order.id, status: PaymentStatus.PENDING },
        data: { status: PaymentStatus.EXPIRED, expiredAt: new Date() },
      });
      for (const sellerOrder of order.sellerOrders) {
        for (const item of sellerOrder.items) {
          await tx.inventory.update({
            where: { productId: item.productId },
            data: { reservedQuantity: { decrement: item.quantity } },
          });
          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              actorId: order.customerId,
              type: "ORDER_RELEASE",
              quantityDelta: item.quantity,
              reason: `Payment expired: order ${order.id}`,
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
      expiredOrderIds.push(order.id);
    });
  }

  return { expiredCount: expiredOrderIds.length, expiredOrderIds };
};

export const PaymentService = {
  listPayments,
  createPayment,
  updatePaymentStatus,
  getPaymentByOrder,
  expirePendingOnlinePayments,
};
