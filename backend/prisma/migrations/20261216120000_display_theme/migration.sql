-- Standing customer-display template: the background used when no timed
-- banner is running (Settings > Customer display). Additive only.
ALTER TABLE "ShopSettings" ADD COLUMN "displayTheme" TEXT;
