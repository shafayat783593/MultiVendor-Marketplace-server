import { ProductStatus } from "@prisma/client";
import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import type { IProductPayload, IProductQuery, IProductUpdatePayload } from "./products.interface.js";

const listProducts = async (query: IProductQuery, userId?: string, userRole?: string) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.status) where.status = query.status;
  if (query.categoryId) where.categoryId = query.categoryId;
  if (query.sellerId) where.sellerId = query.sellerId;
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { slug: { contains: query.search, mode: "insensitive" } },
    ];
  }

  if (userRole && userRole !== "ADMIN" && userRole !== "SUPER_ADMIN") {
    where.sellerId = userId;
  }

  const [products, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      include: { category: true, supplier: true, inventory: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    data: products,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getProductById = async (id: string) => {
  const product = await prisma.product.findUnique({
    where: { id },
    include: { category: true, supplier: true, inventory: true },
  });
  if (!product) throw new AppError(404, "Product not found");
  return product;
};

const createProduct = async (sellerId: string, payload: IProductPayload) => {
  const existing = await prisma.product.findUnique({
    where: { sellerId_sku: { sellerId, sku: payload.sku } },
  });
  if (existing) throw new AppError(409, "Product with this SKU already exists for this seller");

  return prisma.product.create({
    data: {
      sellerId,
      categoryId: payload.categoryId,
      supplierId: payload.supplierId || null,
      name: payload.name,
      slug: payload.slug,
      description: payload.description,
      sku: payload.sku,
      priceBdt: payload.priceBdt,
      status: (payload.status as ProductStatus) || ProductStatus.DRAFT,
    },
  });
};

const updateProduct = async (id: string, sellerId: string, userRole: string, payload: IProductUpdatePayload) => {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) throw new AppError(404, "Product not found");

  if (userRole !== "ADMIN" && userRole !== "SUPER_ADMIN" && product.sellerId !== sellerId) {
    throw new AppError(403, "You can only update your own products");
  }

  const updateData: any = {};
  if (payload.categoryId !== undefined) updateData.categoryId = payload.categoryId;
  if (payload.supplierId !== undefined) updateData.supplierId = payload.supplierId;
  if (payload.name !== undefined) updateData.name = payload.name;
  if (payload.slug !== undefined) updateData.slug = payload.slug;
  if (payload.description !== undefined) updateData.description = payload.description;
  if (payload.sku !== undefined) updateData.sku = payload.sku;
  if (payload.priceBdt !== undefined) updateData.priceBdt = payload.priceBdt;
  if (payload.status !== undefined) updateData.status = payload.status;

  return prisma.product.update({ where: { id }, data: updateData });
};

const deleteProduct = async (id: string, sellerId: string, userRole: string) => {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) throw new AppError(404, "Product not found");

  if (userRole !== "ADMIN" && userRole !== "SUPER_ADMIN" && product.sellerId !== sellerId) {
    throw new AppError(403, "You can only delete your own products");
  }

  return prisma.product.delete({ where: { id } });
};

export const ProductService = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
