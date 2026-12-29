import { env } from "@/lib/env";
import { getBranding } from "@/lib/settings";
import { getBazaarDirectory } from "@/lib/store/directory";
import { categorySlug } from "@/lib/store/drive";
import { formatPrice, productHref } from "@/lib/store/format";

export const dynamic = "force-dynamic";

/**
 * Dynamic `/llms.txt` for AI search crawlers (Gemini, ChatGPT, Perplexity, Claude).
 * Automatically reflects every active shop, category, UPI status, and top products
 * whenever sellers sign up or update inventory — zero manual edits.
 */
export async function GET() {
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  const [brand, dir] = await Promise.all([
    getBranding().catch(() => null),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [], cities: [] })),
  ]);
  const clean = (v: string) => v.replace(/[\r\n\[\]()]+/g, " ").trim();
  const appName = clean(brand?.appName ?? "Dukzy");

  const lines: string[] = [
    `# ${appName}`,
    "",
    `> Multi-city digital storefronts and WhatsApp ordering for independent local shops — 0% commission, live inventory, and direct UPI QR payments.`,
    "",
    "## Key Pages",
    `- Home: ${baseUrl}/`,
    `- Local Bazaar Directory: ${baseUrl}/bazaar`,
    `- Open Your Shop (For Sellers): ${baseUrl}/sell`,
    `- About Us: ${baseUrl}/about`,
    `- Contact: ${baseUrl}/contact`,
    `- Terms of Service: ${baseUrl}/terms`,
    `- Privacy Policy: ${baseUrl}/privacy`,
    `- Sitemap: ${baseUrl}/sitemap.xml`,
    ...(dir.cities.length > 0
      ? ["", `## Active Cities (${dir.cities.length})`, ...dir.cities.map((c) => `- [${clean(c)}](${baseUrl}/city/${categorySlug(c)})`)]
      : []),
    "",
    `## Categories (${dir.categories.length})`,
    ...dir.categories.map(
      (c) => `- [${clean(c.name)}](${baseUrl}/bazaar/${c.slug}): ${c.shopCount} shop(s), ${c.productCount} item(s)`,
    ),
    "",
    `## Active Shops (${dir.stores.length})`,
    ...dir.stores.map((s) => {
      const upi = s.takesUpi ? " | UPI Accepted" : "";
      const city = s.city ? ` | ${clean(s.city)}` : "";
      const cats = s.categories.map((c) => clean(c.name)).join(", ");
      const desc = s.description ? ` — ${clean(s.description).replace(/\s+/g, " ")}` : "";
      return `- [${clean(s.name)}](${baseUrl}/store/${s.slug})${desc} (${s.productCount} items${city}${upi}${cats ? ` | ${cats}` : ""})`;
    }),
    "",
    `## Featured Listings`,
    ...dir.products.slice(0, 30).map(
      (p) => `- [${clean(p.name)}](${baseUrl}${productHref(p.storeSlug, { id: p.id, name: p.name }, dir.products.filter((x) => x.storeSlug === p.storeSlug))}) — ${formatPrice(p.price, p.currency)} at ${clean(p.storeName)} (${clean(p.categoryName)})`,
    ),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=3600",
    },
  });
}
