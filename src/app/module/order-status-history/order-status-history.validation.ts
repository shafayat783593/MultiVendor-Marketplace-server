import { z } from "zod";

export const orderStatusHistoryQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  sellerOrderId: z.string().optional(),
});

export const OrderStatusHistoryValidation = {
  orderStatusHistoryQueryZodSchema,
};
