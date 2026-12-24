import { z } from "zod";

export const returnStatusHistoryQueryZodSchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  returnRequestId: z.string().optional(),
});

export const ReturnStatusHistoryValidation = {
  returnStatusHistoryQueryZodSchema,
};
