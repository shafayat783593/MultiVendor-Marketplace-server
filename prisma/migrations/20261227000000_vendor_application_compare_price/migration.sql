ALTER TABLE "Product" ADD COLUMN "compareAtPriceBdt" DECIMAL(12,2);

ALTER TABLE "SellerProfile"
ADD COLUMN "ownerName" TEXT,
ADD COLUMN "businessType" TEXT,
ADD COLUMN "description" TEXT,
ADD COLUMN "logoUrl" TEXT,
ADD COLUMN "nidNumber" TEXT,
ADD COLUMN "nidDocumentUrl" TEXT,
ADD COLUMN "tradeLicenseDocUrl" TEXT,
ADD COLUMN "tinNumber" TEXT,
ADD COLUMN "district" TEXT,
ADD COLUMN "postalCode" TEXT,
ADD COLUMN "website" TEXT,
ADD COLUMN "bankName" TEXT,
ADD COLUMN "bankAccountName" TEXT,
ADD COLUMN "bankAccountNumber" TEXT,
ADD COLUMN "bankBranch" TEXT,
ADD COLUMN "bkashNumber" TEXT,
ADD COLUMN "productCategories" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "yearsInBusiness" INTEGER;
