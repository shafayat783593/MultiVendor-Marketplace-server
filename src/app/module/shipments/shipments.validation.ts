import { z } from "zod";
import { ShipmentStatus } from "@prisma/client";

export const shipmentZodSchema = z.object({
  sellerOrderId: z.string().min(1, "Seller order ID is required"),
  carrierName: z.string().optional(),
  trackingReference: z.string().optional(),
});

export const shipmentStatusZodSchema = z.object({
  status: z.nativeEnum(ShipmentStatus),
});

export const shipmentQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  status: z.string().optional(),
});

export const ShipmentValidation = {
  shipmentZodSchema,
  shipmentStatusZodSchema,
  shipmentQueryZodSchema,
};
