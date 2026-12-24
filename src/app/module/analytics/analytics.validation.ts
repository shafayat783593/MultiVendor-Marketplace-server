import { z } from "zod";

export const analyticsQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const AnalyticsValidation = {
  analyticsQueryZodSchema,
};
