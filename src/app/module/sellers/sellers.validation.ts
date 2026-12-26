import { z } from "zod";
import { SellerStatus } from "@prisma/client";

const bdPhone = z
  .string()
  .regex(/^01[3-9]\d{8}$/, "Invalid Bangladeshi phone number (e.g. 017XXXXXXXX)");

const doc = z.string().url().startsWith("https://res.cloudinary.com/", "Upload the file first");
const optionalText = z.string().trim().max(200).optional();

export const sellerApplicationZodSchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required").max(120),
  ownerName: z.string().trim().min(2, "Owner name is required").max(120),
  businessType: z.enum(["SOLE_PROPRIETORSHIP", "PARTNERSHIP", "LIMITED_COMPANY", "INDIVIDUAL"]),
  description: z
    .string()
    .trim()
    .min(30, "Describe your business in at least 30 characters")
    .max(1000),
  phone: bdPhone,
  email: z.string().email("Invalid email"),
  address: z.string().trim().min(5, "Address is required").max(300),
  district: z.string().trim().min(2, "District is required").max(60),
  postalCode: z.string().regex(/^\d{4}$/, "Postal code must be 4 digits"),
  nidNumber: z.string().regex(/^(\d{10}|\d{13}|\d{17})$/, "NID must be 10, 13 or 17 digits"),
  nidDocumentUrl: doc.optional(),
  tradeLicenseNo: z.string().trim().min(3, "Trade license number is required").max(60),
  tradeLicenseDocUrl: doc.optional(),
  logoUrl: doc.optional(),
  bannerUrl: doc.optional(),
  tinNumber: optionalText,
  website: z.string().url("Enter a full URL, e.g. https://example.com").optional(),
  productCategories: z.array(z.string().max(60)).min(1, "Pick at least one category").max(10),
  yearsInBusiness: z.coerce.number().int().min(0).max(100),
  bankName: optionalText,
  bankAccountName: optionalText,
  bankAccountNumber: z
    .string()
    .regex(/^\d{8,20}$/, "Account number must be 8-20 digits")
    .optional(),
  bankBranch: optionalText,
  bkashNumber: bdPhone.optional(),
});

// after approval, identity and licence fields are locked
export const sellerProfileZodSchema = sellerApplicationZodSchema
  .omit({
    ownerName: true,
    businessType: true,
    nidNumber: true,
    nidDocumentUrl: true,
    tradeLicenseNo: true,
    tradeLicenseDocUrl: true,
  })
  .partial();

export const sellerStatusZodSchema = z
  .object({
    status: z.nativeEnum(SellerStatus),
    rejectionReason: z.string().trim().max(500).optional(),
  })
  .refine(
    (v) => !["REJECTED", "SUSPENDED"].includes(v.status) || (v.rejectionReason?.length ?? 0) >= 5,
    {
      message: "Give a reason (at least 5 characters)",
      path: ["rejectionReason"],
    },
  );

export const sellerQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  status: z.string().optional(),
  search: z.string().optional(),
});

export const SellerValidation = {
  sellerApplicationZodSchema,
  sellerProfileZodSchema,
  sellerStatusZodSchema,
  sellerQueryZodSchema,
};
