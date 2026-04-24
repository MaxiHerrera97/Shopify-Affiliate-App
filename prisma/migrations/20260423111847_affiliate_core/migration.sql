/*
  Warnings:

  - You are about to drop the column `commission` on the `Affiliate` table. All the data in the column will be lost.
  - Added the required column `shop` to the `Affiliate` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Affiliate` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "ShopSettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "cappedAmount" REAL NOT NULL DEFAULT 100,
    "currencyCode" TEXT NOT NULL DEFAULT 'USD',
    "billingPlanName" TEXT NOT NULL DEFAULT 'Affiliate Usage Plan',
    "isTestMode" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Conversion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "affiliateId" TEXT NOT NULL,
    "affiliateCode" TEXT NOT NULL,
    "sourceEventId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "orderName" TEXT,
    "checkoutToken" TEXT,
    "orderTotal" REAL NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "appFeeAmount" REAL NOT NULL,
    "affiliateCommissionAmount" REAL NOT NULL,
    "billingStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "billingError" TEXT,
    "rawPayload" TEXT NOT NULL,
    "processedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Conversion_affiliateId_fkey" FOREIGN KEY ("affiliateId") REFERENCES "Affiliate" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Conversion_shop_fkey" FOREIGN KEY ("shop") REFERENCES "ShopSettings" ("shop") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UsageCharge" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "conversionId" TEXT NOT NULL,
    "subscriptionLineItemId" TEXT NOT NULL,
    "usageRecordId" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "errorMessage" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UsageCharge_conversionId_fkey" FOREIGN KEY ("conversionId") REFERENCES "Conversion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "UsageCharge_shop_fkey" FOREIGN KEY ("shop") REFERENCES "ShopSettings" ("shop") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Affiliate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT,
    "commissionRate" REAL NOT NULL DEFAULT 0.1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Affiliate_shop_fkey" FOREIGN KEY ("shop") REFERENCES "ShopSettings" ("shop") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Affiliate" ("code", "createdAt", "id", "name") SELECT "code", "createdAt", "id", "name" FROM "Affiliate";
DROP TABLE "Affiliate";
ALTER TABLE "new_Affiliate" RENAME TO "Affiliate";
CREATE INDEX "Affiliate_shop_createdAt_idx" ON "Affiliate"("shop", "createdAt");
CREATE UNIQUE INDEX "Affiliate_shop_code_key" ON "Affiliate"("shop", "code");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "ShopSettings_shop_key" ON "ShopSettings"("shop");

-- CreateIndex
CREATE INDEX "Conversion_shop_processedAt_idx" ON "Conversion"("shop", "processedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Conversion_shop_sourceEventId_key" ON "Conversion"("shop", "sourceEventId");

-- CreateIndex
CREATE UNIQUE INDEX "Conversion_shop_orderId_key" ON "Conversion"("shop", "orderId");

-- CreateIndex
CREATE UNIQUE INDEX "UsageCharge_conversionId_key" ON "UsageCharge"("conversionId");

-- CreateIndex
CREATE UNIQUE INDEX "UsageCharge_idempotencyKey_key" ON "UsageCharge"("idempotencyKey");

-- CreateIndex
CREATE INDEX "UsageCharge_shop_createdAt_idx" ON "UsageCharge"("shop", "createdAt");
