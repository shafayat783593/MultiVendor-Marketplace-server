import { z } from "zod";
import { SellerStatus } from "@prisma/client";

const bdPhone = z
  .string()
  .regex(/^01[3-9]\d{8}$/, "Invalid Bangladeshi phone number (e.g. 017XXXXXXXX)");

export const sellerProfileZodSchema = z.object({
  businessName: z.string().min(2, "Business name is required"),
  tradeLicenseNo: z.string().optional(),
  phone: bdPhone,
  email: z.string().email("Invalid email"),
  address: z.string().min(5, "Address is required"),
});

export const sellerStatusZodSchema = z.object({
  status: z.nativeEnum(SellerStatus),
  rejectionReason: z.string().optional(),
});

export const sellerQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  status: z.string().optional(),
  search: z.string().optional(),
});

export const SellerValidation = {
  sellerProfileZodSchema,
  sellerStatusZodSchema,
  sellerQueryZodSchema,
};
