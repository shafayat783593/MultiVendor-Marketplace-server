import { z } from "zod";
import { SupplierStatus } from "@prisma/client";

const bdPhone = z
  .string()
  .regex(/^01[3-9]\d{8}$/, "Invalid Bangladeshi phone number (e.g. 017XXXXXXXX)");

export const supplierZodSchema = z.object({
  businessName: z.string().min(2, "Business name is required"),
  contactPerson: z.string().min(2, "Contact person is required"),
  phone: bdPhone,
  email: z.string().email("Invalid email"),
  address: z.string().min(5, "Address is required"),
});

export const supplierStatusZodSchema = z.object({
  status: z.nativeEnum(SupplierStatus),
});

export const supplierQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  status: z.string().optional(),
  search: z.string().optional(),
});

export const SupplierValidation = {
  supplierZodSchema,
  supplierStatusZodSchema,
  supplierQueryZodSchema,
};
