import { z } from "zod";
import { ProductStatus } from "@prisma/client";

export const productZodSchema = z.object({
  compareAtPriceBdt: z
    .string()
    .refine((v) => v === "" || Number(v) >= 0, "Compare price must be a number")
    .nullable()
    .optional(),
  features: z.array(z.string().trim().min(2).max(80)).max(8).optional(),
  categoryId: z.string().min(1, "Category ID is required"),
  supplierId: z.string().optional(),
  name: z.string().min(2, "Product name is required"),
  slug: z.string().min(2, "Slug is required"),
  description: z.string().min(10, "Description is required"),
  imageUrl: z.string().url().startsWith("https://res.cloudinary.com/").optional(),
  imagePublicId: z.string().optional(),
  sku: z.string().min(1, "SKU is required"),
  priceBdt: z
    .string()
    .refine(
      (val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0,
      "Price must be a valid positive number",
    ),
  status: z.nativeEnum(ProductStatus).optional(),
});

export const productQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  status: z.string().optional(),
  categoryId: z.string().optional(),
  sellerId: z.string().optional(),
  search: z.string().optional(),
});

export const productUpdateZodSchema = z.object({
  compareAtPriceBdt: z
    .string()
    .refine((v) => v === "" || Number(v) >= 0, "Compare price must be a number")
    .nullable()
    .optional(),
  features: z.array(z.string().trim().min(2).max(80)).max(8).optional(),
  categoryId: z.string().optional(),
  supplierId: z.string().optional(),
  name: z.string().min(2).optional(),
  slug: z.string().min(2).optional(),
  description: z.string().min(10).optional(),
  imageUrl: z.string().url().startsWith("https://res.cloudinary.com/").optional(),
  imagePublicId: z.string().optional(),
  sku: z.string().min(1).optional(),
  priceBdt: z.string().optional(),
  status: z.nativeEnum(ProductStatus).optional(),
});

export const ProductValidation = {
  productZodSchema,
  productQueryZodSchema,
  productUpdateZodSchema,
};
