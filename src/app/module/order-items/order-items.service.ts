import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import type { IOrderItemQuery } from "./order-items.interface.js";

const listOrderItems = async (query: IOrderItemQuery) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.sellerOrderId) where.sellerOrderId = query.sellerOrderId;
  if (query.productId) where.productId = query.productId;

  const [items, total] = await prisma.$transaction([
    prisma.orderItem.findMany({
      where,
      skip,
      take: limit,
      include: { sellerOrder: true, product: true },
      orderBy: { id: "asc" },
    }),
    prisma.orderItem.count({ where }),
  ]);

  return {
    data: items,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getOrderItemById = async (id: string, userId?: string, userRole?: string) => {
  const item = await prisma.orderItem.findUnique({
    where: { id },
    include: { sellerOrder: true, product: true },
  });

  if (!item) throw new AppError(404, "Order item not found");

  if (userRole && userRole !== "ADMIN" && userRole !== "SUPER_ADMIN") {
    const sellerOrder = await prisma.sellerOrder.findUnique({
      where: { id: item.sellerOrderId },
    });
    if (!sellerOrder || sellerOrder.sellerId !== userId) {
      throw new AppError(403, "Not authorized");
    }
  }

  return item;
};

export const OrderItemService = {
  listOrderItems,
  getOrderItemById,
};
