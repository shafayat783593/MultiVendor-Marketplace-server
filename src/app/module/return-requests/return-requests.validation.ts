import { z } from "zod";
import { ReturnStatus } from "@prisma/client";

export const returnRequestZodSchema = z.object({
  sellerOrderId: z.string().min(1, "Seller order ID is required"),
  orderItemId: z.string().min(1, "Order item ID is required"),
  quantity: z.number().int().positive("Quantity must be positive"),
  reason: z.string().min(5, "Reason is required"),
});

export const returnRequestStatusZodSchema = z.object({
  status: z.nativeEnum(ReturnStatus),
  note: z.string().optional(),
  isResellable: z.boolean().optional(),
});

export const returnRequestQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  status: z.string().optional(),
});

export const ReturnRequestValidation = {
  returnRequestZodSchema,
  returnRequestStatusZodSchema,
  returnRequestQueryZodSchema,
};
