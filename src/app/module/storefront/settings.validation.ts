import { z } from "zod";

/** Contact details shown on the public contact page. An empty value hides that card. */
export const siteSettingsZodSchema = z.object({
  supportEmail: z.union([z.literal(""), z.string().trim().email("Enter a valid email")]),
  supportPhone: z.string().trim().max(30),
  address: z.string().trim().max(200),
});
