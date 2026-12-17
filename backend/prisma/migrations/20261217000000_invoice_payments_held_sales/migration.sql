-- Phase 2: InvoicePayment — one row per tender on a sale.
-- Keeps Invoice.paymentMethod for backward compat (last method used).
-- All existing invoices gain one synthetic row via the INSERT … SELECT below.
CREATE TABLE "InvoicePayment" (
  "id"         INTEGER PRIMARY KEY AUTOINCREMENT,
  "invoiceId"  INTEGER NOT NULL REFERENCES "Invoice"("id") ON DELETE CASCADE,
  "method"     TEXT NOT NULL,
  "amount"     REAL NOT NULL,
  "reference"  TEXT,
  "createdAt"  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "InvoicePayment_invoiceId_idx" ON "InvoicePayment"("invoiceId");

-- Back-fill: every existing invoice gets one InvoicePayment row so the
-- payments endpoint and reports work consistently for historical bills.
INSERT INTO "InvoicePayment" ("invoiceId", "method", "amount", "createdAt")
SELECT "id", "paymentMethod", "amountPaid", "createdAt"
FROM "Invoice"
WHERE "amountPaid" > 0;

-- Phase 3: HeldSale — a parked cart the cashier can resume later.
CREATE TABLE "HeldSale" (
  "id"        INTEGER PRIMARY KEY AUTOINCREMENT,
  "userId"    INTEGER NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "cart"      TEXT NOT NULL,
  "holdName"  TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" DATETIME
);

CREATE INDEX "HeldSale_userId_idx" ON "HeldSale"("userId");
