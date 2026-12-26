-- Unified multi-vertical store type (SHOP = products/cart, BOUTIQUE = services/appointments)
ALTER TABLE "Store" ADD COLUMN "businessType" TEXT NOT NULL DEFAULT 'SHOP';
