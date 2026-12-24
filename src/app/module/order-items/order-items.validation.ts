import { z } from "zod";

export const orderItemQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  sellerOrderId: z.string().optional(),
  productId: z.string().optional(),
});

export const OrderItemValidation = {
  orderItemQueryZodSchema,
};
