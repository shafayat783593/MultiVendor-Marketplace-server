/**
 * Adds the demo products to the database (safe to run again).
 *   npx tsx prisma/seed/demo.ts
 *
 * The product list is in ./products.ts
 * It uses the database in DATABASE_URL, so check your .env before running.
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../../src/app/lib/prisma.js";
import { PRODUCTS } from "./products.js";

/** "Home & Kitchen" becomes "home-kitchen" */
const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// 1. The demo vendor who owns these products.
// The password is never written in the code. Set SEED_VENDOR_PASSWORD to choose it,
// otherwise a random one is made and nobody can sign in with it.
const chosenPassword = process.env.SEED_VENDOR_PASSWORD;
const passwordHash = await bcrypt.hash(chosenPassword || randomBytes(24).toString("hex"), 12);

const user = await prisma.user.upsert({
  where: { email: "demo.vendor@example.com" },
  update: chosenPassword ? { passwordHash } : {},
  create: {
    email: "demo.vendor@example.com",
    fullName: "Demo Vendor",
    role: "VENDOR",
    passwordHash,
  },
});

const seller = await prisma.sellerProfile.upsert({
  where: { userId: user.id },
  update: {},
  create: {
    userId: user.id,
    businessName: "Gadget Hub",
    description: "Sneakers, fashion, home goods and gadgets delivered across Bangladesh.",
    district: "Chattogram",
    yearsInBusiness: 4,
    productCategories: ["Sneakers", "Fashion", "Gadgets"],
    phone: "01712345678",
    email: user.email,
    address: "Agrabad, Chattogram",
    status: "APPROVED",
  },
});

// 2. The products
for (const item of PRODUCTS) {
  const category = await prisma.category.upsert({
    where: { name: item.category },
    update: {},
    create: { name: item.category, slug: slugify(item.category) },
  });

  const slug = slugify(item.name);
  const details = {
    categoryId: category.id,
    name: item.name,
    description: item.description,
    features: item.features,
    priceBdt: item.price,
    compareAtPriceBdt: item.oldPrice ?? null,
    imageUrl: item.imageUrl,
  };

  await prisma.product.upsert({
    where: { sellerId_sku: { sellerId: seller.id, sku: slug } },
    update: details,
    create: {
      ...details,
      sellerId: seller.id,
      slug,
      sku: slug,
      status: "ACTIVE",
      inventory: { create: { physicalQuantity: 25 } },
    },
  });
}

// 3. Hide the old drawing (SVG) products of the demo vendor, if they were seeded before.
// They are archived, not deleted, so old orders still work.
const archived = await prisma.product.updateMany({
  where: { sellerId: seller.id, status: "ACTIVE", imageUrl: { startsWith: "/seed/" } },
  data: { status: "ARCHIVED" },
});

console.log(`Seeded ${PRODUCTS.length} products. Archived ${archived.count} old drawing products.`);
await prisma.$disconnect();
process.exit(0);
