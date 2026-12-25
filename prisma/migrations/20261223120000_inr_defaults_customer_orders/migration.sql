-- New workspaces start in rupees and Indian time; existing ones keep theirs
ALTER TABLE "Organization" ALTER COLUMN "currency" SET DEFAULT 'INR',
ALTER COLUMN "timezone" SET DEFAULT 'Asia/Kolkata';

-- CreateIndex
CREATE INDEX "StoreOrder_storeId_customerPhone_idx" ON "StoreOrder"("storeId", "customerPhone");

-- The platform currency defaults to INR from here on. Where it was never saved, plan prices are in
-- USD cents: with any price of your own the platform stays in USD, and the untouched starter plans
-- get rupee prices.
INSERT INTO "Setting" ("key", "value", "updatedAt")
SELECT 'billing', '{"currency":"USD"}'::jsonb, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Setting" WHERE "key" = 'billing')
  AND EXISTS (SELECT 1 FROM "Plan" WHERE ("priceMonthly" > 0 OR "priceYearly" > 0) AND NOT (
    ("name" = 'Starter' AND "priceMonthly" = 1900 AND "priceYearly" = 19000)
    OR ("name" = 'Pro' AND "priceMonthly" = 4900 AND "priceYearly" = 49000)
    OR ("name" = 'Business' AND "priceMonthly" = 9900 AND "priceYearly" = 99000)));
UPDATE "Plan" SET "priceMonthly" = 49900, "priceYearly" = 499000
WHERE "name" = 'Starter' AND "priceMonthly" = 1900 AND "priceYearly" = 19000 AND NOT EXISTS (SELECT 1 FROM "Setting" WHERE "key" = 'billing');
UPDATE "Plan" SET "priceMonthly" = 99900, "priceYearly" = 999000
WHERE "name" = 'Pro' AND "priceMonthly" = 4900 AND "priceYearly" = 49000 AND NOT EXISTS (SELECT 1 FROM "Setting" WHERE "key" = 'billing');
UPDATE "Plan" SET "priceMonthly" = 199900, "priceYearly" = 1999000
WHERE "name" = 'Business' AND "priceMonthly" = 9900 AND "priceYearly" = 99000 AND NOT EXISTS (SELECT 1 FROM "Setting" WHERE "key" = 'billing');
