import { z } from "zod";
import { PaymentMethod } from "@prisma/client";

export const orderZodSchema = z.object({
  paymentMethod: z.nativeEnum(PaymentMethod),
  shippingAddress: z.string().min(5, "Shipping address is required"),
});

export const orderQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  status: z.string().optional(),
  paymentStatus: z.string().optional(),
});

export const OrderValidation = {
  orderZodSchema,
  orderQueryZodSchema,
};
