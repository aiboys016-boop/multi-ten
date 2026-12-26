-- AlterTable
ALTER TABLE "StoreOrder" ADD COLUMN "couponCode" TEXT;
ALTER TABLE "StoreOrder" ADD COLUMN "discountAmount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "StoreCoupon" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'PERCENT',
    "value" INTEGER NOT NULL,
    "minOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoreCoupon_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StoreCoupon_storeId_code_key" ON "StoreCoupon"("storeId", "code");
CREATE INDEX "StoreCoupon_storeId_isActive_idx" ON "StoreCoupon"("storeId", "isActive");

-- AddForeignKey
ALTER TABLE "StoreCoupon" ADD CONSTRAINT "StoreCoupon_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
