import { z } from "zod";

export const cartItemZodSchema = z.object({
  productId: z.string().min(1, "Product ID is required"),
  quantity: z.number().int().positive("Quantity must be positive"),
});

export const cartQuantityZodSchema = z.object({
  quantity: z.number().int().positive("Quantity must be positive").max(1000),
});

export const CartValidation = {
  cartQuantityZodSchema,
  cartItemZodSchema,
};
