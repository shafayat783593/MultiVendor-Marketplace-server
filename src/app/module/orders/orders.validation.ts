import { z } from "zod";
import { PaymentMethod } from "@prisma/client";

/** Where the parcel goes */
const shippingZodSchema = z.object({
  name: z.string().trim().min(2, "Receiver name is required").max(120),
  phone: z.string().regex(/^01[3-9]\d{8}$/, "Phone must look like 017XXXXXXXX"),
  district: z.string().trim().min(2, "District is required").max(60),
  upazila: z.string().trim().min(2, "Upazila / thana is required").max(60),
  address: z.string().trim().min(5, "House, road and area are required").max(300),
});

export const orderZodSchema = z.object({
  paymentMethod: z.nativeEnum(PaymentMethod),
  shipping: shippingZodSchema,
  // "Buy now" sends the items here. Without it, the whole cart is ordered.
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive().max(1000),
      }),
    )
    .min(1)
    .max(1)
    .optional(),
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
