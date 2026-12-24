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
 * Release pending ONLINE_GATEWAY reservations older than 30 minutes.
 * COD payments are never expired (they don't have a gateway timeout).
 * This should be called periodically (e.g., via cron or a worker).
 */
const expirePendingOnlinePayments = async () => {
  const cutoff = new Date(Date.now() - PAYMENT_EXPIRY.ONLINE_MINUTES * 60 * 1000);

  const expiredPayments = await prisma.payment.findMany({
    where: {
      method: PaymentMethod.ONLINE_GATEWAY,
      status: PaymentStatus.PENDING,
      expiredAt: { lt: cutoff },
    },
    include: { order: true },
  });

  const results = [];
  for (const payment of expiredPayments) {
    // Mark payment as expired
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: PaymentStatus.EXPIRED, expiredAt: new Date() },
    });

    // If order is still PENDING, release reserved stock and cancel
    const order = payment.order;
    if (order && order.status === OrderStatus.PENDING && order.paymentStatus === PaymentStatus.PENDING) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.EXPIRED,
          paymentStatus: PaymentStatus.EXPIRED,
        },
      });

      // Release reserved stock for all seller orders
      const sellerOrders = await prisma.sellerOrder.findMany({
        where: { orderId: order.id },
        include: { items: { include: { product: true } } },
      });

      for (const sellerOrder of sellerOrders) {
        for (const item of sellerOrder.items) {
          await prisma.inventory.update({
            where: { productId: item.productId },
            data: { reservedQuantity: { decrement: item.quantity } },
          });

          await prisma.stockMovement.create({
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

        await prisma.sellerOrder.update({
          where: { id: sellerOrder.id },
          data: { status: "CANCELLED" },
        });
      }
    }

    results.push(payment.id);
  }

  return { expiredCount: results.length, expiredPaymentIds: results };
};

export const PaymentService = {
  listPayments,
  createPayment,
  updatePaymentStatus,
  getPaymentByOrder,
  expirePendingOnlinePayments,
};
