import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { MessageCircle } from "lucide-react";
import { LanguageSwitch } from "@/components/language-switch";
import { Signboard } from "@/components/store/signboard";
import { shopTranslator } from "@/i18n/shop";
import { env } from "@/lib/env";
import { formatPrice, productHref, whatsappOgImage } from "@/lib/store/format";
import { safeJsonLd } from "@/lib/store/directory";
import { getPublicStore } from "@/lib/store/public";
import { DEMO_STORE_PHONE } from "@/lib/store/schema";
import { shopTexts } from "@/lib/store/visitor";
import { Storefront } from "./storefront";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ p?: string | string[] }> };

/** The shop's (or a shared product's) name and photo in the browser tab and in the WhatsApp link preview */
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, { p }] = await Promise.all([params, searchParams]);
  const store = await getPublicStore(slug);
  if (!store) return {};
  const t = await shopTranslator(store.language);
  const product = store.open ? store.products.find((x) => x.id === p) : undefined;
  const title = product ? `${product.name}, ${formatPrice(product.price, store.currency)}` : store.name;
  const description = product ? product.description || t("orderFrom", { shop: store.name }) : store.description || t("browse", { shop: store.name });
  const rawImage = product?.images[0] || store.logoUrl || store.products.find((x) => x.images[0])?.images[0];
  const ogImage = whatsappOgImage(rawImage);
  const canonicalPath = product ? productHref(store.slug, product, store.products) : `/store/${store.slug}`;
  return {
    metadataBase: new URL(env().APP_URL),
    title: { absolute: product ? `${title} · ${store.name}` : store.name },
    description,
    alternates: { canonical: canonicalPath },
    openGraph: { title, description, siteName: store.name, type: "website", ...(ogImage ? { images: [{ url: ogImage, width: 1200, height: 1200, type: "image/jpeg", alt: product?.name ?? store.name }] } : {}) },
    twitter: { card: ogImage ? "summary_large_image" : "summary", title, description, ...(ogImage ? { images: [ogImage] } : {}) },
  };
}

export default async function PublicStorePage({ params }: Props) {
  const store = await getPublicStore((await params).slug);
  if (!store) notFound();
  const texts = await shopTexts(store.language);
  if (!store.open) {
    const t = await shopTranslator(texts.locale);
    return (
      <main className="flex min-h-dvh flex-col" lang={texts.locale}>
        <Signboard name={store.name} color={store.boardColor} as="h1" className="sm:px-10" />
        <div className="shutter flex flex-1 items-center justify-center px-6 py-10">
          <div className="slip-shadow w-full max-w-xs -rotate-2">
            <div className="bg-white px-6 py-7 text-center">
              <p className="text-3xl font-extrabold">{t("closed")}</p>
              <p className="mt-2 text-base text-muted-foreground">{t("closedText")}</p>
              <a href={`https://wa.me/${store.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex h-12 items-center gap-2 rounded-md bg-[#0c7a43] px-5 text-base font-bold text-white">
                <MessageCircle className="size-5" /> {t("leaveMessage")}
              </a>
              <NextIntlClientProvider {...texts}><LanguageSwitch className="mt-2 block w-full" /></NextIntlClientProvider>
            </div>
          </div>
        </div>
        <div className="shutter-foot" />
      </main>
    );
  }
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: store.name,
    url: `${baseUrl}/store/${store.slug}`,
    description: store.description || undefined,
    image: store.logoUrl || store.products.find((x) => x.images[0])?.images[0] || undefined,
    ...(store.whatsappNumber && store.whatsappNumber !== DEMO_STORE_PHONE ? { telephone: `+${store.whatsappNumber}` } : {}),
    ...(store.mapsUrl ? { hasMap: store.mapsUrl } : {}),
    ...(store.instagramUrl ? { sameAs: [store.instagramUrl] } : {}),
    paymentAccepted: store.takesUpi ? "Cash, UPI, WhatsApp Order" : "Cash, WhatsApp Order",
    ...(store.city
      ? {
          address: { "@type": "PostalAddress", addressLocality: store.city, addressCountry: "IN" },
          areaServed: { "@type": "City", name: store.city },
        }
      : {}),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `${store.name} catalog`,
      itemListElement: store.products.slice(0, 25).map((p) => ({
        "@type": "Offer",
        url: `${baseUrl}${productHref(store.slug, p, store.products)}`,
        price: p.price,
        priceCurrency: store.currency,
        itemCondition: "https://schema.org/NewCondition",
        availability: "https://schema.org/InStock",
        itemOffered: {
          "@type": "Product",
          name: p.name,
          description: p.description || undefined,
          sku: p.id,
          ...(p.images[0] ? { image: p.images[0] } : {}),
        },
      })),
    },
  };
  return (
    <NextIntlClientProvider {...texts}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <Storefront store={store} />
    </NextIntlClientProvider>
  );
}
