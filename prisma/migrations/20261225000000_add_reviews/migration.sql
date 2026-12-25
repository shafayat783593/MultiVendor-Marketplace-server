CREATE TABLE "Review" ("id" TEXT PRIMARY KEY, "productId" TEXT NOT NULL REFERENCES "Product"("id"), "userId" TEXT NOT NULL REFERENCES "User"("id"), "rating" INTEGER NOT NULL, "content" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE UNIQUE INDEX "Review_productId_userId_key" ON "Review"("productId", "userId");
CREATE TABLE "ReviewSummary" ("productId" TEXT PRIMARY KEY REFERENCES "Product"("id"), "content" TEXT NOT NULL);
