import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { getEntitlements } from "@/lib/billing/entitlements";
import { db } from "@/lib/db";
import { resolveDriveImage, resolveDriveImageOrNull } from "./drive";

const tag = (slug: string) => `store:${slug}`;

class StoreNotFound extends Error {}

/**
 * What the public store page shows, cached for 30 seconds so a link that goes viral doesn't hit
 * the database on every visit. Changes in the dashboard show at once (see refreshPublicStore).
 * `open` is false when the owner closed the shop or the workspace is locked.
 */
export async function getPublicStore(slug: string) {
  if (!/^[a-z0-9-]{2,60}$/.test(slug)) return null;
  const load = unstable_cache(
    async () => {
      const store = await db.store.findUnique({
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
          categories: { orderBy: { name: "asc" }, select: { id: true, name: true, parentId: true } },
          products: {
            where: { isAvailable: true, OR: [{ stock: null }, { stock: { gt: 0 } }] },
            orderBy: { createdAt: "desc" },
            select: { id: true, name: true, description: true, price: true, compareAtPrice: true, images: true, variants: true, categoryId: true, stock: true },
          },
        },
      });
      // Thrown, so made-up links don't fill the cache
      if (!store) throw new StoreNotFound();
      const { orgId, isActive, upiId, ...view } = store;
      return {
        ...view,
        logoUrl: resolveDriveImageOrNull(view.logoUrl, 256),
        coverUrl: resolveDriveImageOrNull(view.coverUrl, 1600),
        products: view.products.map((p) => ({ ...p, images: p.images.map((src) => resolveDriveImage(src, 1200)) })),
        takesUpi: !!upiId,
        open: isActive && !(await getEntitlements(orgId)).locked,
      };
    },
    ["public-store", slug],
    { revalidate: 30, tags: [tag(slug)] },
  );
  try {
    return await load();
  } catch (err) {
    if (err instanceof StoreNotFound) return null;
    throw err;
  }
}

export type PublicStore = NonNullable<Awaited<ReturnType<typeof getPublicStore>>>;

/** Shows a dashboard change on the public store, home page (/), and /bazaar right away */
export function refreshPublicStore(...slugs: string[]) {
  for (const slug of new Set(slugs)) revalidateTag(tag(slug), { expire: 0 });
  revalidateTag("bazaar-directory", { expire: 0 });
}
