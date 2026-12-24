import { z } from "zod";

export const cartItemZodSchema = z.object({
  productId: z.string().min(1, "Product ID is required"),
  quantity: z.number().int().positive("Quantity must be positive"),
});

export const CartValidation = {
  cartItemZodSchema,
};
