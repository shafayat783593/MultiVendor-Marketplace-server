import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  Prisma,
  PrismaClient,
  ProductStatus,
  Role,
  SellerStatus,
  StockMovementType,
  SupplierStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import pg from "pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash("ChangeMe@123", 12);

  // 1. First SUPER_ADMIN (BR-17)
  const superAdmin = await prisma.user.upsert({
    where: { email: "superadmin@marketplace.local" },
    update: {},
    create: {
      email: "superadmin@marketplace.local",
      passwordHash,
      fullName: "Super Admin",
      phone: "+8801700000001",
      role: Role.SUPER_ADMIN,
    },
  });

  // 2. Sample ADMIN
  await prisma.user.upsert({
    where: { email: "admin@marketplace.local" },
    update: {},
    create: {
      email: "admin@marketplace.local",
      passwordHash,
      fullName: "Marketplace Admin",
      phone: "+8801700000002",
      role: Role.ADMIN,
    },
  });

  // 3. Sample CUSTOMER
  await prisma.user.upsert({
    where: { email: "customer@marketplace.local" },
    update: {},
    create: {
      email: "customer@marketplace.local",
      passwordHash,
      fullName: "Demo Customer",
      phone: "+8801700000003",
      role: Role.CUSTOMER,
    },
  });

  // 4. Categories
  const electronics = await prisma.category.upsert({
    where: { slug: "electronics" },
    update: {},
    create: { name: "Electronics", slug: "electronics", isActive: true },
  });

  const accessories = await prisma.category.upsert({
    where: { slug: "accessories" },
    update: {},
    create: {
      name: "Accessories",
      slug: "accessories",
      parentId: electronics.id,
      isActive: true,
    },
  });

  // 5. Two Approved Vendors (SRS 11.1 MVP Release Gate)
  const vendorsSeed = [
    {
      email: "vendor1@marketplace.local",
      fullName: "Vendor One",
      businessName: "Dhaka Tech Hub",
      sku: "SKU-TH-01",
      productName: "USB-C GaN Charger 65W",
      priceBdt: "2450.00",
      stock: 25,
    },
    {
      email: "vendor2@marketplace.local",
      fullName: "Vendor Two",
      businessName: "Chattogram Gear",
      sku: "SKU-CG-01",
      productName: "Mechanical Keycap Set",
      priceBdt: "1850.00",
      stock: 15,
    },
  ];

  for (const v of vendorsSeed) {
    const user = await prisma.user.upsert({
      where: { email: v.email },
      update: {},
      create: {
        email: v.email,
        passwordHash,
        fullName: v.fullName,
        phone: "+8801700000010",
        role: Role.VENDOR,
      },
    });

    const seller = await prisma.sellerProfile.upsert({
      where: { userId: user.id },
      update: { status: SellerStatus.APPROVED, reviewedById: superAdmin.id },
      create: {
        userId: user.id,
        businessName: v.businessName,
        phone: "+8801700000010",
        email: v.email,
        address: "Dhaka, Bangladesh",
        status: SellerStatus.APPROVED,
        reviewedById: superAdmin.id,
        reviewedAt: new Date(),
      },
    });

    const supplier = await prisma.supplier.upsert({
      where: { id: `seed-supplier-${seller.id}` },
      update: {},
      create: {
        id: `seed-supplier-${seller.id}`,
        sellerId: seller.id,
        businessName: `${v.businessName} Wholesale`,
        contactPerson: "Ops Manager",
        phone: "+8801700000099",
        email: `supplier-${user.id}@marketplace.local`,
        address: "Motijheel, Dhaka",
        status: SupplierStatus.ACTIVE,
      },
    });

    const product = await prisma.product.upsert({
      where: { sellerId_sku: { sellerId: seller.id, sku: v.sku } },
      update: {},
      create: {
        sellerId: seller.id,
        categoryId: accessories.id,
        supplierId: supplier.id,
        name: v.productName,
        slug: v.sku.toLowerCase(),
        description: `${v.productName} for MVP testing`,
        sku: v.sku,
        priceBdt: new Prisma.Decimal(v.priceBdt),
        status: ProductStatus.ACTIVE,
      },
    });

    await prisma.inventory.upsert({
      where: { productId: product.id },
      update: {},
      create: {
        productId: product.id,
        physicalQuantity: v.stock,
        reservedQuantity: 0,
        lowStockThreshold: 5,
      },
    });

    const existingMovement = await prisma.stockMovement.findFirst({
      where: {
        productId: product.id,
        type: StockMovementType.INITIAL_STOCK,
      },
    });

    if (!existingMovement) {
      await prisma.stockMovement.create({
        data: {
          productId: product.id,
          actorId: user.id,
          type: StockMovementType.INITIAL_STOCK,
          quantityDelta: v.stock,
          reason: "Seed initial stock",
        },
      });
    }
  }

  // Extra demo products for storefront/shop
  const extraProducts = [
    { sellerEmail: "vendor1@marketplace.local", name: "iPhone 15 128GB", slug: "iphone-15-128gb", sku: "SKU-TH-02", price: "114900.00", stock: 18, categorySlug: "electronics", desc: "Apple iPhone 15 with A16 Bionic chip and 48MP camera." },
    { sellerEmail: "vendor1@marketplace.local", name: "Samsung Galaxy S24 Ultra", slug: "samsung-galaxy-s24-ultra", sku: "SKU-TH-03", price: "142900.00", stock: 12, categorySlug: "electronics", desc: "Samsung Galaxy S24 Ultra with S Pen and 200MP camera." },
    { sellerEmail: "vendor2@marketplace.local", name: "MacBook Air M2 13-inch", slug: "macbook-air-m2-13", sku: "SKU-CG-02", price: "134900.00", stock: 7, categorySlug: "electronics", desc: "Apple MacBook Air 13-inch with M2 chip, 8GB RAM, 256GB SSD." },
    { sellerEmail: "vendor2@marketplace.local", name: "Sony WH-1000XM5 Headphones", slug: "sony-wh-1000xm5", sku: "SKU-CG-03", price: "29500.00", stock: 24, categorySlug: "electronics", desc: "Industry-leading noise cancelling wireless headphones." },
    { sellerEmail: "vendor1@marketplace.local", name: "Apple Watch Series 9", slug: "apple-watch-series-9", sku: "SKU-TH-04", price: "41900.00", stock: 10, categorySlug: "electronics", desc: "Apple Watch Series 9 GPS, 41mm aluminum case." },
    { sellerEmail: "vendor2@marketplace.local", name: "Canon EOS R50 Camera", slug: "canon-eos-r50", sku: "SKU-CG-04", price: "78900.00", stock: 9, categorySlug: "electronics", desc: "Canon EOS R50 mirrorless camera with RF-S 18-45mm lens kit." },
  ];

  for (const p of extraProducts) {
    const sellerUser = await prisma.user.findUnique({ where: { email: p.sellerEmail } });
    if (!sellerUser) continue;
    const seller = await prisma.sellerProfile.findUnique({ where: { userId: sellerUser.id } });
    if (!seller) continue;
    const category = await prisma.category.findUnique({ where: { slug: p.categorySlug } });
    if (!category) continue;

    const product = await prisma.product.upsert({
      where: { sellerId_sku: { sellerId: seller.id, sku: p.sku } },
      update: { name: p.name, description: p.desc, priceBdt: new Prisma.Decimal(p.price), status: ProductStatus.ACTIVE },
      create: {
        sellerId: seller.id,
        categoryId: category.id,
        name: p.name,
        slug: p.slug,
        description: p.desc,
        sku: p.sku,
        priceBdt: new Prisma.Decimal(p.price),
        status: ProductStatus.ACTIVE,
      },
    });

    await prisma.inventory.upsert({
      where: { productId: product.id },
      update: { physicalQuantity: p.stock },
      create: { productId: product.id, physicalQuantity: p.stock, reservedQuantity: 0, lowStockThreshold: 5 },
    });

    const existingMovement = await prisma.stockMovement.findFirst({
      where: { productId: product.id, type: StockMovementType.INITIAL_STOCK },
    });
    if (!existingMovement) {
      await prisma.stockMovement.create({
        data: { productId: product.id, actorId: sellerUser.id, type: StockMovementType.INITIAL_STOCK, quantityDelta: p.stock, reason: "Seed initial stock" },
      });
    }
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });