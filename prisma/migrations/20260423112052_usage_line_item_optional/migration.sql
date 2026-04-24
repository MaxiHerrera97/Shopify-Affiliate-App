-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_UsageCharge" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "conversionId" TEXT NOT NULL,
    "subscriptionLineItemId" TEXT,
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
INSERT INTO "new_UsageCharge" ("amount", "conversionId", "createdAt", "currencyCode", "errorMessage", "id", "idempotencyKey", "shop", "status", "subscriptionLineItemId", "updatedAt", "usageRecordId") SELECT "amount", "conversionId", "createdAt", "currencyCode", "errorMessage", "id", "idempotencyKey", "shop", "status", "subscriptionLineItemId", "updatedAt", "usageRecordId" FROM "UsageCharge";
DROP TABLE "UsageCharge";
ALTER TABLE "new_UsageCharge" RENAME TO "UsageCharge";
CREATE UNIQUE INDEX "UsageCharge_conversionId_key" ON "UsageCharge"("conversionId");
CREATE UNIQUE INDEX "UsageCharge_idempotencyKey_key" ON "UsageCharge"("idempotencyKey");
CREATE INDEX "UsageCharge_shop_createdAt_idx" ON "UsageCharge"("shop", "createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
