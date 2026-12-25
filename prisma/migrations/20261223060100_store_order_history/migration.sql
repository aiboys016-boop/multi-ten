-- Orders keep their items when a product is deleted, order numbers count up per store, and
-- 10-digit Indian WhatsApp numbers get their country code. Existing orders are kept.

-- DropForeignKey
ALTER TABLE "StoreOrderItem" DROP CONSTRAINT "StoreOrderItem_productId_fkey";

-- Order items: copy the product name, then let the product go away
ALTER TABLE "StoreOrderItem" ADD COLUMN "productName" TEXT;
UPDATE "StoreOrderItem" i SET "productName" = p."name" FROM "StoreProduct" p WHERE p."id" = i."productId";
ALTER TABLE "StoreOrderItem" ALTER COLUMN "productName" SET NOT NULL,
ALTER COLUMN "productId" DROP NOT NULL;

-- Per-store order numbers: existing orders keep theirs, each store continues after its highest
ALTER TABLE "Store" ADD COLUMN "lastOrderNumber" INTEGER NOT NULL DEFAULT 0;
UPDATE "Store" s SET "lastOrderNumber" = o.n FROM (SELECT "storeId", MAX("orderNumber") AS n FROM "StoreOrder" GROUP BY "storeId") o WHERE o."storeId" = s."id";
ALTER TABLE "StoreOrder" ALTER COLUMN "orderNumber" DROP DEFAULT;
DROP SEQUENCE IF EXISTS "StoreOrder_orderNumber_seq";

-- wa.me links need the country code
UPDATE "Store" SET "whatsappNumber" = '91' || RIGHT("whatsappNumber", 10) WHERE "currency" = 'INR' AND "whatsappNumber" ~ '^0?[6-9][0-9]{9}$';
UPDATE "StoreOrder" o SET "customerPhone" = '91' || RIGHT(o."customerPhone", 10) FROM "Store" s WHERE s."id" = o."storeId" AND s."currency" = 'INR' AND o."customerPhone" ~ '^0?[6-9][0-9]{9}$';

-- CreateIndex
CREATE UNIQUE INDEX "StoreOrder_storeId_orderNumber_key" ON "StoreOrder"("storeId", "orderNumber");

-- CreateIndex
CREATE INDEX "StoreOrderItem_productId_idx" ON "StoreOrderItem"("productId");

-- AddForeignKey
ALTER TABLE "StoreOrderItem" ADD CONSTRAINT "StoreOrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "StoreProduct"("id") ON DELETE SET NULL ON UPDATE CASCADE;
