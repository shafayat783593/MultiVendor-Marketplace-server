-- Product selling points
ALTER TABLE "Product" ADD COLUMN "features" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Vendor store cover image
ALTER TABLE "SellerProfile" ADD COLUMN "bannerUrl" TEXT;

-- Delivery contact and location
ALTER TABLE "Order" ADD COLUMN "shippingName" TEXT,
  ADD COLUMN "shippingPhone" TEXT,
  ADD COLUMN "shippingDistrict" TEXT,
  ADD COLUMN "shippingUpazila" TEXT;

-- Admin editable site settings
CREATE TABLE "SiteSetting" (
  "key" TEXT NOT NULL,
  "value" JSONB NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SiteSetting_pkey" PRIMARY KEY ("key")
);
