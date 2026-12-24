import { prisma } from "../../lib/prisma.js";
import type { IOrderStatusHistoryQuery } from "./order-status-history.interface.js";

const listOrderStatusHistory = async (query: IOrderStatusHistoryQuery) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.sellerOrderId) where.sellerOrderId = query.sellerOrderId;

  const [history, total] = await prisma.$transaction([
    prisma.orderStatusHistory.findMany({
      where,
      skip,
      take: limit,
      include: { sellerOrder: true, actorUser: true, actorSeller: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.orderStatusHistory.count({ where }),
  ]);

  return {
    data: history,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

export const OrderStatusHistoryService = {
  listOrderStatusHistory,
};
