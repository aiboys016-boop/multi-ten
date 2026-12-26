-- AlterTable
ALTER TABLE "StoreCategory" ADD COLUMN "parentId" TEXT;

-- CreateIndex
CREATE INDEX "StoreCategory_storeId_parentId_idx" ON "StoreCategory"("storeId", "parentId");
CREATE INDEX "StoreProduct_storeId_categoryId_isAvailable_idx" ON "StoreProduct"("storeId", "categoryId", "isAvailable");

-- AddForeignKey
ALTER TABLE "StoreCategory" ADD CONSTRAINT "StoreCategory_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "StoreCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
