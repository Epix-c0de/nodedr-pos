-- Backups, credit limits, wholesale prices, break bulk, expiry batches, expenses. Additive only.
ALTER TABLE "ShopSettings" ADD COLUMN "defaultCreditLimit" REAL;
ALTER TABLE "ShopSettings" ADD COLUMN "backupEnabled" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "ShopSettings" ADD COLUMN "backupKeep" INTEGER NOT NULL DEFAULT 14;
ALTER TABLE "ShopSettings" ADD COLUMN "backupLastAt" DATETIME;

ALTER TABLE "Product" ADD COLUMN "wholesalePrice" REAL;
ALTER TABLE "Product" ADD COLUMN "wholesaleMinQty" REAL;
ALTER TABLE "Product" ADD COLUMN "bulkParentId" INTEGER REFERENCES "Product" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Product" ADD COLUMN "unitsPerParent" REAL;

ALTER TABLE "Customer" ADD COLUMN "creditLimit" REAL;
ALTER TABLE "Customer" ADD COLUMN "priceLevel" TEXT NOT NULL DEFAULT 'RETAIL';
ALTER TABLE "Customer" ADD COLUMN "lastRemindedAt" DATETIME;

CREATE TABLE "Batch" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "productId" INTEGER NOT NULL,
    "code" TEXT,
    "expiryDate" TEXT NOT NULL,
    "quantity" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Batch_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "Batch_productId_idx" ON "Batch"("productId");

CREATE TABLE "StockConversion" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "parentId" INTEGER NOT NULL,
    "childId" INTEGER NOT NULL,
    "parentQuantity" REAL NOT NULL,
    "childQuantity" REAL NOT NULL,
    "userName" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Expense" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "date" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "note" TEXT,
    "paidBy" TEXT NOT NULL DEFAULT 'CASH',
    "userName" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Expense_date_idx" ON "Expense"("date");
