import "server-only";
import { cache } from "react";
import { revalidateTag, unstable_cache } from "next/cache";
import { getEntitlements } from "@/lib/billing/entitlements";
import { purgeEdgeCache, readEdgeCache, writeEdgeCache } from "@/lib/cf-cache";
import { db } from "@/lib/db";
import { getBilling, getStoreFeatures, giftFeeForStore } from "@/lib/settings";
import { BAZAAR_DIR_CACHE_KEY, isOrgLockedForDirectory } from "./directory";
import { resolveDriveImage, resolveDriveImageOrNull } from "./drive";

const tag = (slug: string) => `store:${slug}`;
const storeCacheKey = (slug: string) => `public-store/${slug}`;

class StoreNotFound extends Error {}

async function fetchPublicStoreFromDb(slug: string) {
  // Run store lookup, billing settings, and gift features in parallel (1 round-trip instead of 3)
  const [store, billing, features] = await Promise.all([
    db.store.findUnique({
      where: { slug },
      select: {
        orgId: true,
        name: true,
        slug: true,
        description: true,
        city: true,
        businessType: true,
        logoUrl: true,
        coverUrl: true,
        mapsUrl: true,
        instagramUrl: true,
        currency: true,
        whatsappNumber: true,
        isActive: true,
        boardColor: true,
        language: true,
        upiId: true,
        org: {
          select: {
            suspendedAt: true,
            subscription: { select: { status: true, currentPeriodEnd: true } },
          },
        },
        categories: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, parentId: true } },
        products: {
          where: { isAvailable: true, OR: [{ stock: null }, { stock: { gt: 0 } }] },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
          select: { id: true, name: true, description: true, price: true, compareAtPrice: true, images: true, variants: true, categoryId: true, stock: true },
        },
      },
    }),
    getBilling(),
    getStoreFeatures(),
  ]);
  // Thrown, so made-up links don't fill the cache
  if (!store) throw new StoreNotFound();
  const { orgId, isActive, upiId, org, ...view } = store;
  const locked = billing.enabled && !org.subscription && billing.signupPlanId
    ? Boolean((await getEntitlements(orgId)).locked)
    : isOrgLockedForDirectory(org, billing);
  const open = isActive && !locked;
  if (!open) {
    return {
      ...view,
      description: null,
      logoUrl: resolveDriveImageOrNull(view.logoUrl, 256),
      coverUrl: null,
      mapsUrl: null,
      instagramUrl: null,
      categories: [],
      products: [],
      takesUpi: false,
      giftWrapEnabled: false,
      giftWrapFee: 0,
      open: false,
    };
  }
  const wrapFee = giftFeeForStore(view.slug, view.currency, features);
  return {
    ...view,
    logoUrl: resolveDriveImageOrNull(view.logoUrl, 256),
    coverUrl: resolveDriveImageOrNull(view.coverUrl, 1600),
    products: view.products.map((p) => ({ ...p, images: p.images.map((src) => resolveDriveImage(src, 1200)) })),
    takesUpi: !!upiId,
    giftWrapEnabled: wrapFee > 0,
    giftWrapFee: wrapFee,
    open: true,
  };
}

/**
 * What the public store page shows, deduped per render (`React.cache`) and cached for 60 seconds
 * in Cloudflare's regional Cache API (`caches.default`) + Next.js `unstable_cache`, so a viral link
 * doesn't hit Neon DB on every visit. Changes in the dashboard purge at once (see refreshPublicStore).
 */
export const getPublicStore = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{2,60}$/.test(slug)) return null;
  type StoreView = Awaited<ReturnType<typeof fetchPublicStoreFromDb>>;
  const cached = await readEdgeCache<StoreView>(storeCacheKey(slug));
  if (cached) return cached;

  const load = unstable_cache(() => fetchPublicStoreFromDb(slug), ["public-store", slug], { revalidate: 60, tags: [tag(slug)] });
  try {
    const data = await load();
    await writeEdgeCache(storeCacheKey(slug), data, 60);
    return data;
  } catch (err) {
    if (err instanceof StoreNotFound) return null;
    throw err;
  }
});

export type PublicStore = NonNullable<Awaited<ReturnType<typeof getPublicStore>>>;

/** Shows a dashboard change on the public store, home page (/), and /bazaar right away */
export async function refreshPublicStore(...slugs: string[]) {
  const uniqueSlugs = [...new Set(slugs)];
  for (const slug of uniqueSlugs) revalidateTag(tag(slug), { expire: 0 });
  revalidateTag("bazaar-directory", { expire: 0 });
  await purgeEdgeCache(BAZAAR_DIR_CACHE_KEY, ...uniqueSlugs.map(storeCacheKey));
}
