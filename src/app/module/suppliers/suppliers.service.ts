import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import type {
  ISupplierPayload,
  ISupplierStatusUpdatePayload,
  ISupplierQuery,
} from "./suppliers.interface.js";

const listSuppliers = async (query: ISupplierQuery, sellerId: string) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = { sellerId };
  if (query.status) where.status = query.status;
  if (query.search) {
    where.OR = [
      { businessName: { contains: query.search, mode: "insensitive" } },
      { email: { contains: query.search, mode: "insensitive" } },
    ];
  }

  const [suppliers, total] = await prisma.$transaction([
    prisma.supplier.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.supplier.count({ where }),
  ]);

  return {
    data: suppliers,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getSupplierById = async (id: string, sellerId?: string) => {
  const where: any = { id };
  if (sellerId) where.sellerId = sellerId;

  const supplier = await prisma.supplier.findUnique({ where });
  if (!supplier) throw new AppError(404, "Supplier not found or not authorized");
  return supplier;
};

const createSupplier = async (sellerId: string, payload: ISupplierPayload) => {
  return prisma.supplier.create({
    data: { sellerId, ...payload },
  });
};

const updateSupplier = async (id: string, sellerId: string, payload: ISupplierPayload) => {
  const supplier = await prisma.supplier.findUnique({ where: { id } });
  if (!supplier) throw new AppError(404, "Supplier not found");
  if (supplier.sellerId !== sellerId) {
    throw new AppError(403, "Not authorized to update this supplier");
  }

  return prisma.supplier.update({ where: { id }, data: payload });
};

const updateSupplierStatus = async (
  id: string,
  sellerId: string,
  payload: ISupplierStatusUpdatePayload,
) => {
  const supplier = await prisma.supplier.findUnique({ where: { id } });
  if (!supplier) throw new AppError(404, "Supplier not found");
  if (supplier.sellerId !== sellerId) {
    throw new AppError(403, "Not authorized to update this supplier");
  }

  return prisma.supplier.update({ where: { id }, data: { status: payload.status } });
};

export const SupplierService = {
  listSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  updateSupplierStatus,
};
