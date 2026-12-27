import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import type { ICategoryPayload, ICategoryQuery } from "./categories.interface.js";

const listCategories = async (query: ICategoryQuery) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.isActive !== undefined) where.isActive = query.isActive === "true";
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { slug: { contains: query.search, mode: "insensitive" } },
    ];
  }

  const [categories, total] = await prisma.$transaction([
    prisma.category.findMany({
      where,
      skip,
      take: limit,
      include: { children: true, parent: true },
      orderBy: { name: "asc" },
    }),
    prisma.category.count({ where }),
  ]);

  return {
    data: categories,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getCategoryById = async (id: string) => {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { children: true, parent: true, products: true },
  });
  if (!category) throw new AppError(404, "Category not found");
  return category;
};

const createCategory = async (payload: ICategoryPayload) => {
  const existing = await prisma.category.findUnique({ where: { slug: payload.slug } });
  if (existing) throw new AppError(409, "Category with this slug already exists");

  return prisma.category.create({ data: payload });
};

const updateCategory = async (id: string, payload: ICategoryPayload) => {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) throw new AppError(404, "Category not found");

  if (payload.slug && payload.slug !== category.slug) {
    const existing = await prisma.category.findUnique({ where: { slug: payload.slug } });
    if (existing) throw new AppError(409, "Category with this slug already exists");
  }

  return prisma.category.update({ where: { id }, data: payload });
};

const deleteCategory = async (id: string) => {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true, children: true } } },
  });
  if (!category) throw new AppError(404, "Category not found");
  if (category._count.products || category._count.children)
    throw new AppError(409, "This category is in use. Hide it, or move its products first.");

  return prisma.category.delete({ where: { id } });
};

export const CategoryService = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
