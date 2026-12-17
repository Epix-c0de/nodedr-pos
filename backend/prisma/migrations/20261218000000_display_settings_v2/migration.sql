-- Display settings v2: new columns for the full Stitch template system.
-- All columns are nullable or have safe defaults so existing shops upgrade
-- without any data loss.

ALTER TABLE "ShopSettings" ADD COLUMN "displayTagline"           TEXT;
ALTER TABLE "ShopSettings" ADD COLUMN "displayDarkMode"          BOOLEAN NOT NULL DEFAULT 0;
ALTER TABLE "ShopSettings" ADD COLUMN "displayTillNumber"        TEXT;
ALTER TABLE "ShopSettings" ADD COLUMN "displayTickerMessages"    TEXT;    -- JSON string[]
ALTER TABLE "ShopSettings" ADD COLUMN "displayTickerSpeed"       TEXT NOT NULL DEFAULT 'normal'; -- slow|normal|fast
ALTER TABLE "ShopSettings" ADD COLUMN "displayTickerPause"       BOOLEAN NOT NULL DEFAULT 1;
ALTER TABLE "ShopSettings" ADD COLUMN "displayMpesaCarouselMode" TEXT NOT NULL DEFAULT 'showcase'; -- showcase|pinned
ALTER TABLE "ShopSettings" ADD COLUMN "displayMpesaProducts"     TEXT;    -- JSON number[]
ALTER TABLE "ShopSettings" ADD COLUMN "displayMpesaHeading"      TEXT;
ALTER TABLE "ShopSettings" ADD COLUMN "displayThankYouMessage"   TEXT;
ALTER TABLE "ShopSettings" ADD COLUMN "displaySeasonalAuto"      BOOLEAN NOT NULL DEFAULT 1;
