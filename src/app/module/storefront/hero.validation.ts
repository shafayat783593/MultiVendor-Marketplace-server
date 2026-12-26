import { z } from "zod";

/** A colour such as #EC8961 */
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Colours must look like #AABBCC");

/** A https link, or a file that ships with the frontend (starts with "/") */
const imageUrl = z
  .string()
  .max(1000)
  .refine(
    (v) => v.startsWith("https://") || /^\/[^/]/.test(v),
    "Image must be a https link or a site path",
  );

/** The 15 colours that re-theme the hero when the slide changes */
const theme = z.object({
  bgA: color,
  bgB: color,
  bgDeep: color,
  glow: color,
  ink: color,
  sub: color,
  esp: color,
  gold: color,
  burnt: color,
  tip: color,
  pale: color,
  sh: color,
  disc: color,
  keyInk: color,
  hexS: color,
});

const fraction = z.number().min(0).max(1);

const slide = z.object({
  colourway: z.string().trim().min(1).max(30),
  name: z.string().trim().min(1).max(30),
  isNew: z.boolean(),
  image: imageUrl,
  /** pixel size of the image file */
  width: z.number().int().positive().max(10000),
  height: z.number().int().positive().max(10000),
  /** where the shoe sits inside the image: left, top, right, bottom as 0..1 */
  bbox: z.tuple([fraction, fraction, fraction, fraction]),
  price: z.number().min(0).max(10_000_000),
  /** optional real product that "Add to bag" puts in the cart */
  productId: z.string().max(60),
  theme,
});

const text = z.string().trim().max(80);

export const heroZodSchema = z.object({
  enabled: z.boolean(),
  wheelSteps: z.boolean(),
  autoplay: z.boolean(),
  startIndex: z.number().int().min(0).max(29),
  heading: text,
  category: text,
  descriptionLine1: text,
  descriptionLine2: text,
  accountLabel: text,
  badge: text,
  deliveryText: text,
  features: z.array(z.object({ title: text, subtitle: text })).length(3),
  slides: z.array(slide).min(1).max(30),
});
