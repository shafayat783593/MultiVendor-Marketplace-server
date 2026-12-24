import { prisma } from "../../lib/prisma.js";
import type { IStockMovementPayload, IStockMovementQuery } from "./stock-movements.interface.js";

const listStockMovements = async (query: IStockMovementQuery) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.productId) where.productId = query.productId;
  if (query.type) where.type = query.type;

  const [movements, total] = await prisma.$transaction([
    prisma.stockMovement.findMany({
      where,
      skip,
      take: limit,
      include: { product: true, actor: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.stockMovement.count({ where }),
  ]);

  return {
    data: movements,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const createStockMovement = async (payload: IStockMovementPayload, actorId?: string) => {
  return prisma.stockMovement.create({
    data: {
      productId: payload.productId,
      actorId: actorId ?? null,
      type: payload.type,
      quantityDelta: payload.quantityDelta,
      reason: payload.reason ?? null,
      referenceType: payload.referenceType ?? null,
      referenceId: payload.referenceId ?? null,
    },
    include: { product: true, actor: true },
  });
};

const getMovementsByProduct = async (productId: string) => {
  return prisma.stockMovement.findMany({
    where: { productId },
    include: { actor: true },
    orderBy: { createdAt: "desc" },
  });
};

export const StockMovementService = {
  listStockMovements,
  createStockMovement,
  getMovementsByProduct,
};
