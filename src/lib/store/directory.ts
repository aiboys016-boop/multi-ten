import "server-only";
import { unstable_cache } from "next/cache";
import { getEntitlements } from "@/lib/billing/entitlements";
import { db } from "@/lib/db";
import { categorySlug, resolveDriveImage, resolveDriveImageOrNull } from "./drive";

export interface BazaarStore {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  city: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  boardColor: string;
  currency: string;
  whatsappNumber: string;
  takesUpi: boolean;
  productCount: number;
  ordersCount: number;
  categories: { name: string; slug: string }[];
  coverImage: string | null;
}

export interface BazaarProduct {
  id: string;
  name: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  image: string | null;
  variants: string[];
  stock: number | null;
  categoryName: string;
  categorySlug: string;
  currency: string;
  storeName: string;
  storeSlug: string;
  storeBoardColor: string;
  takesUpi: boolean;
}

export interface BazaarCategory {
  name: string;
  slug: string;
  shopCount: number;
  productCount: number;
  image: string | null;
}

export interface BazaarDirectory {
  stores: BazaarStore[];
  products: BazaarProduct[];
  categories: BazaarCategory[];
  cities: string[];
}

/**
 * Cached public city directory loader for `/bazaar`, `/bazaar/[category]`, and `sitemap.ts`.
 * Excludes inactive stores and billing-locked workspaces.
 */
export const getBazaarDirectory = unstable_cache(
  async (): Promise<BazaarDirectory> => {
    const rawStores = await db.store.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        orgId: true,
        name: true,
        slug: true,
        description: true,
        city: true,
        logoUrl: true,
        coverUrl: true,
        boardColor: true,
        currency: true,
        whatsappNumber: true,
        upiId: true,
        _count: { select: { orders: true } },
        categories: { orderBy: { name: "asc" }, select: { id: true, name: true } },
        products: {
          where: { isAvailable: true, OR: [{ stock: null }, { stock: { gt: 0 } }] },
          orderBy: { createdAt: "desc" },
          take: 60,
          select: {
            id: true,
            name: true,
            description: true,
            price: true,
            compareAtPrice: true,
            images: true,
            variants: true,
            stock: true,
            categoryId: true,
          },
        },
      },
    });

    const entitlements = await Promise.all(
      rawStores.map((s) => getEntitlements(s.orgId).catch(() => ({ locked: false }))),
    );

    const stores: BazaarStore[] = [];
    const products: BazaarProduct[] = [];
    const catMap = new Map<string, { name: string; slug: string; shopIds: Set<string>; productCount: number; image: string | null }>();

    for (let i = 0; i < rawStores.length; i++) {
      const s = rawStores[i]!;
      if (entitlements[i]?.locked) continue;

      const storeCatById = new Map(s.categories.map((c) => [c.id, c.name]));
      const storeCatList = new Map<string, { name: string; slug: string }>();
      const coverUrl = resolveDriveImageOrNull(s.coverUrl, 1000);
      const firstProdImg = s.products.map((p) => resolveDriveImageOrNull(p.images[0], 800)).find(Boolean) ?? null;

      for (const p of s.products) {
        const catName = (p.categoryId ? storeCatById.get(p.categoryId) : null) ?? "Featured";
        const slug = categorySlug(catName) || "featured";
        const img = p.images[0] ? resolveDriveImage(p.images[0], 800) : null;

        storeCatList.set(slug, { name: catName, slug });
        products.push({
          id: p.id,
          name: p.name,
          description: p.description,
          price: p.price,
          compareAtPrice: p.compareAtPrice,
          image: img,
          variants: p.variants,
          stock: p.stock,
          categoryName: catName,
          categorySlug: slug,
          currency: s.currency,
          storeName: s.name,
          storeSlug: s.slug,
          storeBoardColor: s.boardColor,
          takesUpi: !!s.upiId,
        });

        const agg = catMap.get(slug);
        if (agg) {
          agg.shopIds.add(s.id);
          agg.productCount += 1;
          if (!agg.image && img) agg.image = img;
        } else {
          catMap.set(slug, { name: catName, slug, shopIds: new Set([s.id]), productCount: 1, image: img });
        }
      }

      stores.push({
        id: s.id,
        name: s.name,
        slug: s.slug,
        description: s.description,
        city: s.city,
        logoUrl: resolveDriveImageOrNull(s.logoUrl, 256),
        coverUrl,
        boardColor: s.boardColor,
        currency: s.currency,
        whatsappNumber: s.whatsappNumber,
        takesUpi: !!s.upiId,
        productCount: s.products.length,
        ordersCount: s._count.orders,
        categories: [...storeCatList.values()],
        coverImage: coverUrl ?? firstProdImg,
      });
    }

    const categories: BazaarCategory[] = [...catMap.values()]
      .map((c) => ({
        name: c.name,
        slug: c.slug,
        shopCount: c.shopIds.size,
        productCount: c.productCount,
        image: c.image,
      }))
      .sort((a, b) => b.productCount - a.productCount);

    const cities = [...new Set(stores.map((s) => s.city?.trim()).filter((c): c is string => Boolean(c)))].sort((a, b) => a.localeCompare(b));
    return { stores, products, categories, cities };
  },
  ["bazaar-directory"],
  { revalidate: 60 },
);

/** Escapes `<` so embedded JSON-LD cannot break out of `<script>` tags */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
