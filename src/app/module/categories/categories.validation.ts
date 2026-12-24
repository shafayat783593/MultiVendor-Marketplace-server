import { z } from "zod";

export const categoryZodSchema = z.object({
  name: z.string().min(2, "Category name is required"),
  slug: z.string().min(2, "Slug is required"),
  parentId: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const categoryQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  isActive: z.string().optional(),
  search: z.string().optional(),
});

export const CategoryValidation = {
  categoryZodSchema,
  categoryQueryZodSchema,
};
