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

export const sellerApplyZodSchema = z.object({
  businessName: z.string().min(2, "Business name is required"),
  tradeLicenseNo: z.string().optional(),
  phone: bdPhone,
  email: z.string().email("Invalid email"),
  address: z.string().min(5, "Address is required"),
});

export const AuthValidation = {
  registerZodSchema,
  loginZodSchema,
  sellerApplyZodSchema,
};
