import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

initOpenNextCloudflareForDev();

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  cacheComponents: false,
  images: { unoptimized: true },
  async headers() {
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
    ];
    const edgeHtmlCache = [{ key: "Cloudflare-CDN-Cache-Control", value: "public, max-age=60, stale-while-revalidate=300" }];
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/demo/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/", headers: edgeHtmlCache },
      { source: "/bazaar", headers: edgeHtmlCache },
      { source: "/bazaar/:category", headers: edgeHtmlCache },
      { source: "/city/:city", headers: edgeHtmlCache },
      { source: "/store/:slug", headers: edgeHtmlCache },
      { source: "/store/:slug/item/:id", headers: edgeHtmlCache },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
