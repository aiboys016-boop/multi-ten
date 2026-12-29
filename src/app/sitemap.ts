import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { getBazaarDirectory } from "@/lib/store/directory";
import { productHref } from "@/lib/store/format";
import { categorySlug } from "@/lib/store/drive";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  const now = new Date();
  const { stores, categories, products, cities } = await getBazaarDirectory().catch(() => ({
    stores: [],
    categories: [],
    products: [],
    cities: [],
  }));

  return [
    { url: baseUrl, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/bazaar`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/sell`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/llms.txt`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
    ...cities.map((c) => ({
      url: `${baseUrl}/city/${categorySlug(c)}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.85,
    })),
    ...categories.map((cat) => ({
      url: `${baseUrl}/bazaar/${cat.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
    ...stores.map((shop) => ({
      url: `${baseUrl}/store/${shop.slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...products.slice(0, 5000).map((p) => ({
      url: `${baseUrl}${productHref(p.storeSlug, { id: p.id, name: p.name }, products.filter((x) => x.storeSlug === p.storeSlug))}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
