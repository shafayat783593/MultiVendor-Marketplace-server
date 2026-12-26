import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import type { IInventoryPayload, IInventoryQuery } from "./inventory.interface.js";

const listInventory = async (query: IInventoryQuery, userId?: string, userRole?: string) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.productId) where.productId = query.productId;

  if (userRole && userRole !== "ADMIN" && userRole !== "SUPER_ADMIN" && userId) {
    where.product = { seller: { userId } };
  }

  const [items, total] = await prisma.$transaction([
    prisma.inventory.findMany({
      where,
      skip,
      take: limit,
      include: { product: { include: { seller: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.inventory.count({ where }),
  ]);

  return {
    data: items,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getInventoryByProduct = async (productId: string, userId?: string, userRole?: string) => {
  const inventory = await prisma.inventory.findUnique({
    where: { productId },
    include: { product: { include: { seller: true } } },
  });
  if (!inventory) throw new AppError(404, "Inventory not found for this product");

  if (userRole && userRole !== "ADMIN" && userRole !== "SUPER_ADMIN" && userId) {
    if (inventory.product.seller.userId !== userId) {
      throw new AppError(403, "Not authorized to view this inventory");
    }
  }

  return inventory;
};

const updateInventory = async (
  id: string,
  payload: IInventoryPayload,
  userId?: string,
  userRole?: string,
) => {
  const inventory = await prisma.inventory.findUnique({
    where: { id },
    include: { product: { include: { seller: true } } },
  });
  if (!inventory) throw new AppError(404, "Inventory not found");

  if (userRole && userRole !== "ADMIN" && userRole !== "SUPER_ADMIN" && userId) {
    if (inventory.product.seller.userId !== userId) {
      throw new AppError(403, "Not authorized to update this inventory");
    }
  }

  const physical = payload.physicalQuantity ?? inventory.physicalQuantity;
  const reserved = payload.reservedQuantity ?? inventory.reservedQuantity;
  if (physical < reserved) {
    throw new AppError(400, "Physical quantity cannot be less than reserved quantity");
  }

  return prisma.inventory.update({
    where: { id },
    data: payload,
    include: { product: { include: { seller: true } } },
  });
};

const adjustStock = async (id: string, delta: number, userId?: string, userRole?: string) => {
  const inventory = await prisma.inventory.findUnique({
    where: { id },
    include: { product: { include: { seller: true } } },
  });
  if (!inventory) throw new AppError(404, "Inventory not found");

  if (userRole && userRole !== "ADMIN" && userRole !== "SUPER_ADMIN" && userId) {
    if (inventory.product.seller.userId !== userId) {
      throw new AppError(403, "Not authorized to adjust this inventory");
    }
  }

  const newPhysical = inventory.physicalQuantity + delta;
  if (newPhysical < 0) throw new AppError(400, "Insufficient physical stock");
  if (newPhysical < inventory.reservedQuantity) {
    throw new AppError(400, "Physical quantity cannot be less than reserved quantity");
  }

  await prisma.stockMovement.create({
    data: {
      productId: inventory.productId,
      actorId: userId ?? null,
      type: delta > 0 ? "MANUAL_ADD" : "MANUAL_DEDUCT",
      quantityDelta: delta,
      reason: "Manual adjustment",
    },
  });
  return prisma.inventory.update({
    where: { id },
    data: { physicalQuantity: newPhysical },
    include: { product: { include: { seller: true } } },
  });
};

export const InventoryService = {
  listInventory,
  getInventoryByProduct,
  updateInventory,
  adjustStock,
};
