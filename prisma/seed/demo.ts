// Run: npx tsx prisma/seed/demo.ts   (safe to run again)
import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../../src/app/lib/prisma.js";

const products: [string, string, number, string][] = [
  ["Audio & Headphones", "Studio Wireless Headphones", 4500, "studio-wireless-headphones"],
  ["Audio & Headphones", "Noise Cancelling Headset", 6200, "noise-cancelling-headset"],
  ["Audio & Headphones", "True Wireless Earbuds", 2200, "true-wireless-earbuds"],
  ["Audio & Headphones", "Portable Bluetooth Speaker", 3100, "portable-bluetooth-speaker"],
  ["Gaming", "Wireless Game Controller", 3500, "wireless-game-controller"],
  ["Gaming", "Pro Wired Controller", 2400, "pro-wired-controller"],
  ["Gaming", "RGB Gaming Headset", 2900, "rgb-gaming-headset"],
  ["Gaming", "Mechanical Keyboard", 4100, "mechanical-keyboard"],
  ["Accessories", "Ergonomic Wireless Mouse", 1200, "ergonomic-wireless-mouse"],
  ["Accessories", "Fast Charger 65W", 1800, "fast-charger-65w"],
  ["Accessories", "Smart Watch", 3900, "smart-watch"],
  ["Accessories", "Compact Keyboard", 1900, "compact-keyboard"],
];
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const user = await prisma.user.upsert({
  where: { email: "demo.vendor@example.com" },
  update: {},
  create: { email: "demo.vendor@example.com", fullName: "Demo Vendor", role: "VENDOR", passwordHash: await bcrypt.hash("Demo@12345", 12) },
});
const seller = await prisma.sellerProfile.upsert({
  where: { userId: user.id },
  update: {},
  create: { userId: user.id, businessName: "Gadget Hub", phone: "01712345678", email: user.email, address: "Dhaka", status: "APPROVED" },
});
for (const [categoryName, name, price, slug] of products) {
  const category = await prisma.category.upsert({ where: { name: categoryName }, update: {}, create: { name: categoryName, slug: slugify(categoryName) } });
  await prisma.product.upsert({
    where: { sellerId_sku: { sellerId: seller.id, sku: slug } },
    update: { imageUrl: `/seed/${slug}.svg` },
    create: { sellerId: seller.id, categoryId: category.id, name, slug, sku: slug, priceBdt: price, status: "ACTIVE", imageUrl: `/seed/${slug}.svg`, description: `${name} for everyday use. Demo product.`, inventory: { create: { physicalQuantity: 25 } } },
  });
}
console.log(`Seeded ${products.length} products.`);
await prisma.$disconnect();
process.exit(0);
