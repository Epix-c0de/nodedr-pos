-- Customer display: brand colour/logo, receipt QR, timed banners. Additive only.
ALTER TABLE "ShopSettings" ADD COLUMN "brandColor" TEXT;
ALTER TABLE "ShopSettings" ADD COLUMN "logoFile" TEXT;
ALTER TABLE "ShopSettings" ADD COLUMN "displayWhatsapp" TEXT;
ALTER TABLE "ShopSettings" ADD COLUMN "displayReceiptQr" BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE "DisplayBanner" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "startTime" TEXT NOT NULL DEFAULT '00:00',
    "endTime" TEXT NOT NULL DEFAULT '23:59',
    "days" TEXT NOT NULL DEFAULT '0123456',
    "startDate" TEXT,
    "endDate" TEXT,
    "theme" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);