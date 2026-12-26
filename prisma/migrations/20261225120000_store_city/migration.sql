-- Additive migration: optional city field on Store for multi-city bazaar filtering & local SEO
ALTER TABLE "Store" ADD COLUMN "city" TEXT;
CREATE INDEX "Store_city_idx" ON "Store"("city");
