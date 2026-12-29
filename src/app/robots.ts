import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = env().APP_URL.replace(/\/$/, "");
  const disallow = ["/app", "/admin", "/api", "/login", "/register", "/forgot-password", "/reset-password", "/verify-email", "/onboarding", "/install", "/invite"];
  const allow = ["/", "/bazaar", "/city/", "/sell", "/store/", "/about", "/contact", "/terms", "/privacy", "/llms.txt"];
  return {
    rules: [
      { userAgent: "*", allow, disallow },
      { userAgent: ["Google-Extended", "GPTBot", "OAI-SearchBot", "PerplexityBot", "ClaudeBot"], allow, disallow },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
