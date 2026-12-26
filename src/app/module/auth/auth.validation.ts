import { z } from "zod";

const bdPhone = z
  .string()
  .regex(/^01[3-9]\d{8}$/, "Invalid Bangladeshi phone number (e.g. 017XXXXXXXX)");

export const registerZodSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  phone: bdPhone.optional(),
});

export const loginZodSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});

export const AuthValidation = {
  registerZodSchema,
  loginZodSchema,
};
