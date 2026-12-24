import { z } from "zod";
import { SellerOrderStatus } from "@prisma/client";

export const sellerOrderStatusZodSchema = z.object({
  status: z.nativeEnum(SellerOrderStatus),
});

export const sellerOrderQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  status: z.string().optional(),
});

export const SellerOrderValidation = {
  sellerOrderStatusZodSchema,
  sellerOrderQueryZodSchema,
};
