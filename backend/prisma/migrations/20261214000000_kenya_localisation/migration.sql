-- Kenya localisation: the KRA PIN (shop, buyers, suppliers) and the per-product
-- VAT class. Additive only — no column is dropped, renamed or rewritten, so
-- every existing row keeps its data and India/Spain shops behave as before
-- (Product.taxClass defaults to STANDARD, which is exactly the old behaviour).
ALTER TABLE "ShopSettings" ADD COLUMN "kraPin" TEXT;
ALTER TABLE "Product" ADD COLUMN "taxClass" TEXT NOT NULL DEFAULT 'STANDARD';
ALTER TABLE "InvoiceItem" ADD COLUMN "taxClass" TEXT;
ALTER TABLE "Customer" ADD COLUMN "kraPin" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "kraPin" TEXT;
ALTER TABLE "Invoice" ADD COLUMN "customerKraPin" TEXT;
