import type { Metadata } from "next";
import Link from "next/link";
import { getLocale } from "next-intl/server";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getSession } from "@/lib/auth/session";
import { getBranding } from "@/lib/settings";
import { getBazaarDirectory } from "@/lib/store/directory";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBranding().catch(() => null);
  const name = brand?.appName ?? "Dukzy";
  return {
    title: "Privacy Policy",
    description: `How ${name} collects, stores, and protects merchant and buyer information.`,
    alternates: { canonical: "/privacy" },
  };
}

export default async function PrivacyPage() {
  const [locale, brand, dir, session] = await Promise.all([
    getLocale(),
    getBranding().catch(() => null),
    getBazaarDirectory().catch(() => ({ stores: [], products: [], categories: [], cities: [] })),
    getSession().catch(() => null),
  ]);
  const hi = locale === "hi";
  const appName = brand?.appName ?? "Dukzy";
  const supportEmail = brand?.supportEmail?.trim() || null;

  const sections = [
    {
      title: "1. What We Collect",
      body: `For registered shopkeepers, we store account details (name, email, hashed password) and the storefront details you enter (shop name, city, WhatsApp number, UPI ID, catalog items, and optional offer codes). For buyers placing an order slip, we store the order items, name, phone number, address/note, and optional gift card message solely so the merchant can fulfill that order.`,
    },
    {
      title: "2. Cookies & Local Storage",
      body: `${appName} uses strictly necessary session cookies for authenticated merchant sign-in and language preference. In your browser, we may store your selected city filter (localStorage key "dd_city") and your current shopping cart per storefront so your browsing experience persists across refreshes.`,
    },
    {
      title: "3. Third-Party Services & Links",
      body: `Storefront links intentionally hand off orders to WhatsApp (wa.me) and payments to your UPI app. External product images may be hosted by the merchant's chosen image host (for example Cloudinary or Google Drive). Application hosting and database storage run on managed cloud infrastructure (Cloudflare Workers and PostgreSQL). We do not sell personal data to advertisers or data brokers.`,
    },
    {
      title: "4. Security Practices",
      body: `Passwords are stored using salted PBKDF2-SHA-256 hashing. Public APIs enforce input validation, rate limits, and workspace isolation so one shop cannot view another shop's orders or customer list. No online system can promise 100% immunity, so please avoid putting sensitive financial credentials in order notes.`,
    },
    {
      title: "5. Access, Correction & Deletion",
      body: supportEmail
        ? `Shopkeepers can edit or remove catalog details inside their dashboard at any time. To request account or order-data deletion, email ${supportEmail} from your registered address or reach out via the Contact page.`
        : `Shopkeepers can edit or remove catalog details inside their dashboard at any time. To request account or order-data deletion, visit the Contact page.`,
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader appName={appName} logoUrl={brand?.logoUrl ?? null} hi={hi} signedIn={Boolean(session)} cities={dir.cities} />

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <nav className="mb-4 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground" aria-label="Breadcrumb">
          <Link prefetch={false} href="/" className="hover:text-foreground">{hi ? "होम" : "Home"}</Link>
          <span className="mx-2 text-border">/</span>
          <strong className="text-primary">Privacy Policy</strong>
        </nav>

        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Privacy Policy</h1>
        <p className="mt-2 text-sm text-muted-foreground">Effective: December 28, 2026 · {appName}</p>

        <div className="mt-8 space-y-6 rounded-2xl border border-border bg-white p-6 sm:p-8">
          {sections.map((s) => (
            <section key={s.title} className="space-y-2 border-b border-border pb-6 last:border-b-0 last:pb-0">
              <h2 className="text-lg font-bold text-foreground">{s.title}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </section>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold">
          <Link prefetch={false} href="/terms" className="text-primary hover:underline">Terms of Service →</Link>
          <Link prefetch={false} href="/contact" className="text-muted-foreground hover:text-foreground hover:underline">Contact Us →</Link>
        </div>
      </main>

      <SiteFooter appName={appName} logoUrl={brand?.logoUrl ?? null} supportEmail={supportEmail} cities={dir.cities} categories={dir.categories} hi={hi} />
    </div>
  );
}
