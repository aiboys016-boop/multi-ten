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
    title: "Terms of Service",
    description: `Terms governing merchant storefronts, WhatsApp orders, and buyer use on ${name}.`,
    alternates: { canonical: "/terms" },
  };
}

export default async function TermsPage() {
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
      title: "1. Platform Role",
      body: `${appName} provides web storefront software that helps independent local shops list products or services and receive structured orders over WhatsApp. ${appName} is not the seller, manufacturer, delivery courier, or payment escrow agent for goods listed by merchants.`,
    },
    {
      title: "2. Independent Merchants & Direct Payments",
      body: `Each shop shown on ${appName} operates independently. Product prices, taxes, stock accuracy, delivery timelines, exchanges, cancellations, and refunds are solely the responsibility of that merchant. Direct UPI QR and cash payments go straight to the merchant's own account without platform commission.`,
    },
    {
      title: "3. Merchant Accounts & Content Rules",
      body: `Shopkeepers are responsible for keeping login credentials secure and ensuring all photos, descriptions, prices, UPI IDs, and WhatsApp numbers they publish are accurate and legally owned or authorized. Illegal, counterfeit, misleading, hateful, or harmful listings are prohibited and may be removed without prior notice.`,
    },
    {
      title: "4. Suspension & Service Changes",
      body: `We may suspend or disable any storefront or workspace that violates these terms, triggers verified fraud complaints, or fails to settle an applicable paid workspace plan. Features, free tier limits, and pricing may evolve over time with notice on the platform.`,
    },
    {
      title: "5. Limitation of Liability",
      body: `To the maximum extent permitted by applicable law, ${appName} is provided on an "as is" basis and is not liable for indirect losses, disputes between buyers and independent merchants, third-party outages (such as WhatsApp, UPI apps, or external image hosts), or temporary downtime.`,
    },
    {
      title: "6. Contact & Updates",
      body: supportEmail
        ? `If you have questions about these terms or want to report a listing, contact us at ${supportEmail} or visit the Contact page. Continued use of ${appName} after updates means you accept the revised terms.`
        : `If you have questions about these terms or want to report a listing, visit the Contact page. Continued use of ${appName} after updates means you accept the revised terms.`,
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader appName={appName} logoUrl={brand?.logoUrl ?? null} hi={hi} signedIn={Boolean(session)} cities={dir.cities} />

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <nav className="mb-4 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground" aria-label="Breadcrumb">
          <Link prefetch={false} href="/" className="hover:text-foreground">{hi ? "होम" : "Home"}</Link>
          <span className="mx-2 text-border">/</span>
          <strong className="text-primary">Terms of Service</strong>
        </nav>

        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Terms of Service</h1>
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
          <Link prefetch={false} href="/privacy" className="text-primary hover:underline">Privacy Policy →</Link>
          <Link prefetch={false} href="/contact" className="text-muted-foreground hover:text-foreground hover:underline">Contact Us →</Link>
        </div>
      </main>

      <SiteFooter appName={appName} logoUrl={brand?.logoUrl ?? null} supportEmail={supportEmail} cities={dir.cities} categories={dir.categories} hi={hi} />
    </div>
  );
}
