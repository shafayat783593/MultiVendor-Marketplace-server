import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { catchAsync } from "../../utils/catchAsync.js";

// Public, read-only. Select only fields that are safe for guests.
const router = Router();
const product = { id: true, name: true, priceBdt: true, compareAtPriceBdt: true, imageUrl: true, seller: { select: { businessName: true } } };
const visible = { status: "ACTIVE" as const, seller: { status: "APPROVED" as const } };

router.get("/most-sold", catchAsync(async (_req, res) => {
  const top = await prisma.orderItem.groupBy({
    by: ["productId"],
    where: { sellerOrder: { status: "DELIVERED" }, product: visible },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: 10,
  });
  const found = await prisma.product.findMany({ where: { id: { in: top.map((t) => t.productId) } }, select: product });
  res.json({ success: true, data: top.map((t) => found.find((p) => p.id === t.productId)) });
}));

router.get("/vendors", catchAsync(async (_req, res) => {
  const data = await prisma.sellerProfile.findMany({ where: { status: "APPROVED" }, select: { id: true, businessName: true, description: true, logoUrl: true, district: true, _count: { select: { products: { where: { status: "ACTIVE" } } } } }, orderBy: { businessName: "asc" } });
  res.json({ success: true, data });
}));

router.get("/vendors/:id", catchAsync(async (req, res) => {
  const data = await prisma.sellerProfile.findFirst({
    where: { id: req.params.id as string, status: "APPROVED" },
    select: { businessName: true, description: true, logoUrl: true, district: true, products: { where: { status: "ACTIVE" }, select: product } },
  });
  if (!data) throw new AppError(404, "Vendor not found");
  res.json({ success: true, data });
}));

export const StorefrontRoutes = router;
