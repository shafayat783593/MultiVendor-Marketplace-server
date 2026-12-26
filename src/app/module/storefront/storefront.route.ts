import { Role } from "@prisma/client";
import { Router } from "express";
import { deliveryFeeFor } from "../../config/constants.js";
import { auth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { heroZodSchema } from "./hero.validation.js";
import { siteSettingsZodSchema } from "./settings.validation.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";

// Public pages data. Select only fields that are safe for guests.
const router = Router();
const product = {
  id: true,
  name: true,
  sellerId: true,
  inventory: { select: { physicalQuantity: true, reservedQuantity: true } },
  category: { select: { id: true, name: true } },
  priceBdt: true,
  compareAtPriceBdt: true,
  imageUrl: true,
  seller: { select: { businessName: true } },
};
const visible = { status: "ACTIVE" as const, seller: { status: "APPROVED" as const } };

router.get(
  "/most-sold",
  catchAsync(async (_req, res) => {
    const top = await prisma.orderItem.groupBy({
      by: ["productId"],
      where: { sellerOrder: { status: "DELIVERED" }, product: visible },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 10,
    });
    const found = await prisma.product.findMany({
      where: { id: { in: top.map((t) => t.productId) } },
      select: product,
    });
    res.json({ success: true, data: top.map((t) => found.find((p) => p.id === t.productId)) });
  }),
);

router.get(
  "/vendors",
  catchAsync(async (_req, res) => {
    const data = await prisma.sellerProfile.findMany({
      where: { status: "APPROVED" },
      select: {
        id: true,
        businessName: true,
        description: true,
        logoUrl: true,
        bannerUrl: true,
        district: true,
        _count: { select: { products: { where: { status: "ACTIVE" } } } },
      },
      orderBy: { businessName: "asc" },
    });
    res.json({ success: true, data });
  }),
);

router.get(
  "/vendors/:id",
  catchAsync(async (req, res) => {
    const data = await prisma.sellerProfile.findFirst({
      where: { id: req.params.id as string, status: "APPROVED" },
      select: {
        id: true,
        businessName: true,
        description: true,
        logoUrl: true,
        bannerUrl: true,
        district: true,
        yearsInBusiness: true,
        productCategories: true,
        createdAt: true,
        products: { where: { status: "ACTIVE" }, select: product },
      },
    });
    if (!data) throw new AppError(404, "Vendor not found");
    res.json({ success: true, data });
  }),
);

/** Delivery charge for one seller's parcel, shown on the checkout page */
router.get("/delivery-charge", (req, res) => {
  const district = String(req.query.district ?? "");
  res.json({ success: true, data: { feePerSeller: deliveryFeeFor(district) } });
});

/** Home page hero. Returns null until an admin saves one; the frontend then uses its defaults. */
router.get(
  "/hero",
  catchAsync(async (_req, res) => {
    const setting = await prisma.siteSetting.findUnique({ where: { key: "hero" } });
    res.json({ success: true, data: setting?.value ?? null });
  }),
);

router.put(
  "/hero",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(heroZodSchema),
  catchAsync(async (req, res) => {
    const value = heroZodSchema.parse(req.body);
    await prisma.siteSetting.upsert({
      where: { key: "hero" },
      create: { key: "hero", value },
      update: { value },
    });
    res.json({ success: true, data: value });
  }),
);

/** Public contact details. Returns null until an admin saves them. */
router.get(
  "/settings",
  catchAsync(async (_req, res) => {
    const setting = await prisma.siteSetting.findUnique({ where: { key: "site" } });
    res.json({ success: true, data: setting?.value ?? null });
  }),
);

router.put(
  "/settings",
  auth(Role.ADMIN, Role.SUPER_ADMIN),
  validateRequest(siteSettingsZodSchema),
  catchAsync(async (req, res) => {
    const value = siteSettingsZodSchema.parse(req.body);
    await prisma.siteSetting.upsert({
      where: { key: "site" },
      create: { key: "site", value },
      update: { value },
    });
    res.json({ success: true, data: value });
  }),
);

export const StorefrontRoutes = router;
