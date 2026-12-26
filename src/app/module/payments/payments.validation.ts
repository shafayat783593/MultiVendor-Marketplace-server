import { z } from "zod";
import { PaymentMethod } from "@prisma/client";

export const paymentZodSchema = z.object({
  orderId: z.string().min(1, "Order ID is required"),
  method: z.nativeEnum(PaymentMethod),
  amountBdt: z
    .string()
    .refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, "Amount must be valid"),
  provider: z.string().optional(),
  providerReference: z.string().optional(),
  idempotencyKey: z.string().optional(),
});

export const paymentQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  orderId: z.string().optional(),
  status: z.string().optional(),
});

export const PaymentValidation = {
  paymentZodSchema,
  paymentQueryZodSchema,
};
