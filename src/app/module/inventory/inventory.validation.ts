import { z } from "zod";

export const inventoryZodSchema = z.object({
  productId: z.string().min(1, "Product ID is required"),
  physicalQuantity: z.number().int().nonnegative().optional(),
  reservedQuantity: z.number().int().nonnegative().optional(),
  lowStockThreshold: z.number().int().nonnegative().optional(),
});

export const inventoryQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  productId: z.string().optional(),
});

export const InventoryValidation = {
  inventoryZodSchema,
  inventoryQueryZodSchema,
};
