import { z } from "zod";
import { StockMovementType } from "@prisma/client";

export const stockMovementZodSchema = z.object({
  productId: z.string().min(1, "Product ID is required"),
  type: z.nativeEnum(StockMovementType),
  quantityDelta: z.number().int(),
  reason: z.string().optional(),
  referenceType: z.string().optional(),
  referenceId: z.string().optional(),
});

export const stockMovementQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  productId: z.string().optional(),
  type: z.string().optional(),
});

export const StockMovementValidation = {
  stockMovementZodSchema,
  stockMovementQueryZodSchema,
};
