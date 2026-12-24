import { z } from "zod";

export const webhookEventZodSchema = z.object({
  provider: z.string().min(1, "Provider is required"),
  eventId: z.string().min(1, "Event ID is required"),
  payloadHash: z.string().optional(),
});

export const webhookEventQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  provider: z.string().optional(),
});

export const WebhookEventValidation = {
  webhookEventZodSchema,
  webhookEventQueryZodSchema,
};
