-- Carousel style for the idle-screen product showcase (Settings > Customer display).
-- Additive only.
ALTER TABLE "ShopSettings" ADD COLUMN "displayCarousel" TEXT NOT NULL DEFAULT 'slide';