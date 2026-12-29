import type { Metadata } from "next";
import { Anek_Devanagari, Anek_Latin, Bodoni_Moda } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { RTL_LOCALES } from "@/i18n/config";
import { env } from "@/lib/env";
import { getBranding } from "@/lib/settings";
import "./globals.css";

// One family for English and Hindi, so shop names and products in either look the same. The width
// axis sets signboards wide and price tags narrow. The Latin cut comes first because its line metrics
// centre text in buttons; Hindi letters load only on pages that use them.
const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek", display: "swap" });
const anekHindi = Anek_Devanagari({ subsets: ["devanagari"], axes: ["wdth"], variable: "--font-anek-hindi", display: "swap", preload: false });
const bodoni = Bodoni_Moda({ subsets: ["latin"], variable: "--font-bodoni", display: "swap", preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBranding().catch(() => null);
  const appName = brand?.appName ?? "Dukzy";
  let metadataBase: URL | undefined;
  try {
    metadataBase = new URL(env().APP_URL.replace(/\/$/, ""));
  } catch {
    metadataBase = undefined;
  }
  return {
    ...(metadataBase ? { metadataBase } : {}),
    title: { default: appName, template: `%s · ${appName}` },
    description: "Multi-city digital storefronts and WhatsApp ordering for independent local shops — 0% commission, direct UPI QR, zero app download.",
    openGraph: {
      siteName: appName,
      type: "website",
    },
    // White-label favicon from Admin › Settings (falls back to /favicon.ico)
    ...(brand?.faviconUrl ? { icons: { icon: brand.faviconUrl } } : {}),
  };
}

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [locale, brand] = await Promise.all([getLocale(), getBranding().catch(() => null)]);
  // Branding color from Admin > Settings (validated hex, so safe to inline)
  const color = brand && HEX_COLOR.test(brand.primaryColor) ? brand.primaryColor : null;
  return (
    <html lang={locale} dir={RTL_LOCALES.includes(locale) ? "rtl" : "ltr"} className={`${anek.variable} ${anekHindi.variable} ${bodoni.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {color && <style>{`:root{--primary:${color};--ring:${color}}`}</style>}
      </head>
      <body className="min-h-full">
        {/* Keep locale for useLocale() in LanguageSwitch without shipping 50 KB of unused messages to public pages */}
        <NextIntlClientProvider locale={locale} messages={{}}>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster richColors position="top-center" />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
