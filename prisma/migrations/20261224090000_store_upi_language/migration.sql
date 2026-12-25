-- CreateEnum
CREATE TYPE "StoreOrderPayment" AS ENUM ('UNPAID', 'CLAIMED', 'PAID');

-- AlterTable
ALTER TABLE "Store" ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'en',
ADD COLUMN     "upiBusiness" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "upiId" TEXT;

-- AlterTable
ALTER TABLE "StoreOrder" ADD COLUMN     "payment" "StoreOrderPayment" NOT NULL DEFAULT 'UNPAID',
ADD COLUMN     "paymentRef" TEXT;
