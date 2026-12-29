import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { env } from "@/lib/env";
import { safeJsonLd } from "@/lib/store/directory";
import { findProductBySegment, formatPrice, productHref, whatsappOgImage } from "@/lib/store/format";
import { getPublicStore } from "@/lib/store/public";
import { shopTexts } from "@/lib/store/visitor";
import { ItemDetail } from "./item-detail";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, id } = await params;
  const store = await getPublicStore(slug);
  const product = store?.open ? findProductBySegment(store.products, id) : undefined;
  if (!store || !product) return {};
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  const canonicalPath = productHref(store.slug, product, store.products);
  const title = `${product.name} — ${formatPrice(product.price, store.currency)} · ${store.name}`;
  const description = product.description || `${product.name} at ${store.name}. Order directly on WhatsApp${store.takesUpi ? " or pay via UPI QR" : ""}.`;
  const rawImage = product.images[0] || store.logoUrl || undefined;
  const ogImage = whatsappOgImage(rawImage);
  return {
    metadataBase: new URL(baseUrl),
    title: { absolute: title },
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title,
      description,
      url: `${baseUrl}${canonicalPath}`,
      siteName: store.name,
      type: "website",
      ...(ogImage ? { images: [{ url: ogImage, width: 1200, height: 1200, type: "image/jpeg", alt: product.name }] } : {}),
    },
    twitter: { card: ogImage ? "summary_large_image" : "summary", title, description, ...(ogImage ? { images: [ogImage] } : {}) },
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug, id } = await params;
  const store = await getPublicStore(slug);
  if (!store || !store.open) notFound();
  const product = findProductBySegment(store.products, id);
  if (!product) notFound();

  const texts = await shopTexts(store.language);
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  const productUrl = `${baseUrl}${productHref(store.slug, product, store.products)}`;
  const storeUrl = `${baseUrl}/store/${store.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
          { "@type": "ListItem", position: 2, name: "Bazaar", item: `${baseUrl}/bazaar` },
          { "@type": "ListItem", position: 3, name: store.name, item: storeUrl },
          { "@type": "ListItem", position: 4, name: product.name, item: productUrl },
        ],
      },
      {
        "@type": "Product",
        name: product.name,
        url: productUrl,
        description: product.description || undefined,
        sku: product.id,
        image: product.images.length ? product.images : undefined,
        brand: { "@type": "Brand", name: store.name },
        offers: {
          "@type": "Offer",
          url: productUrl,
          price: product.price,
          priceCurrency: store.currency,
          itemCondition: "https://schema.org/NewCondition",
          availability: "https://schema.org/InStock",
          seller: { "@type": "Store", name: store.name, url: storeUrl },
        },
      },
    ],
  };

  return (
    <NextIntlClientProvider {...texts}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <ItemDetail store={store} product={product} />
    </NextIntlClientProvider>
  );
}
