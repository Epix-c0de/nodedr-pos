-- M-Pesa STK push (Phase 2): encrypted Daraja credentials on the shop and
-- one row per STK prompt. Additive only — no column is dropped, renamed or
-- rewritten, so every existing row keeps its data and India/Spain shops
-- behave as before.
ALTER TABLE "ShopSettings" ADD COLUMN "mpesaConfigEnc" TEXT;

CREATE TABLE "MpesaPayment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "checkoutRequestId" TEXT NOT NULL,
    "merchantRequestId" TEXT,
    "mpesaReceipt" TEXT,
    "phone" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "resultCode" INTEGER,
    "resultDesc" TEXT,
    "invoiceId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE UNIQUE INDEX "MpesaPayment_checkoutRequestId_key" ON "MpesaPayment"("checkoutRequestId");
CREATE UNIQUE INDEX "MpesaPayment_invoiceId_key" ON "MpesaPayment"("invoiceId");
CREATE INDEX "MpesaPayment_createdAt_idx" ON "MpesaPayment"("createdAt");
