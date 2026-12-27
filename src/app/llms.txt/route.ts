import { env } from "@/lib/env";
import { getBranding } from "@/lib/settings";
import { getBazaarDirectory } from "@/lib/store/directory";
import { formatPrice } from "@/lib/store/format";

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
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [] })),
  ]);
  const appName = brand?.appName ?? "DigiDukaan";

  const lines: string[] = [
    `# ${appName}`,
    "",
    `> Local shops marketplace with direct WhatsApp ordering, live inventory, and instant UPI QR payments.`,
    "",
    "## Key Pages",
    `- Home: ${baseUrl}/`,
    `- Local Bazaar Directory: ${baseUrl}/bazaar`,
    `- Open Your Shop (For Sellers): ${baseUrl}/sell`,
    `- Sitemap: ${baseUrl}/sitemap.xml`,
    "",
    `## Categories (${dir.categories.length})`,
    ...dir.categories.map(
      (c) => `- [${c.name}](${baseUrl}/bazaar/${c.slug}): ${c.shopCount} shop(s), ${c.productCount} item(s)`,
    ),
    "",
    `## Active Shops (${dir.stores.length})`,
    ...dir.stores.map((s) => {
      const upi = s.takesUpi ? " | UPI Accepted" : "";
      const city = s.city ? ` | ${s.city}` : "";
      const cats = s.categories.map((c) => c.name).join(", ");
      const desc = s.description ? ` — ${s.description.replace(/\s+/g, " ").trim()}` : "";
      return `- [${s.name}](${baseUrl}/store/${s.slug})${desc} (${s.productCount} items${city}${upi}${cats ? ` | ${cats}` : ""})`;
    }),
    "",
    `## Featured Listings`,
    ...dir.products.slice(0, 30).map(
      (p) => `- [${p.name}](${baseUrl}/store/${p.storeSlug}?p=${encodeURIComponent(p.id)}) — ${formatPrice(p.price, p.currency)} at ${p.storeName} (${p.categoryName})`,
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
