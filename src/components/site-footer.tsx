import Link from "next/link";
import { Mail } from "lucide-react";
import { Brand } from "@/components/brand";
import type { BazaarCategory } from "@/lib/store/directory";
import { categorySlug } from "@/lib/store/drive";

export interface SiteFooterProps {
  appName: string;
  logoUrl: string | null;
  supportEmail?: string | null;
  cities?: string[];
  categories?: Pick<BazaarCategory, "name" | "slug">[];
  hi?: boolean;
}

/** Shared luxury editorial dark footer matching the Atelier design system (zero 404 links). */
export function SiteFooter({
  appName,
  logoUrl,
  supportEmail = null,
  cities = [],
  categories = [],
  hi = false,
}: SiteFooterProps) {
  return (
    <footer className="relative bg-[#0c0a09] text-stone-300">
      <div className="h-px w-full bg-gradient-to-r from-transparent via-[#b49b67]/60 to-transparent" aria-hidden />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <div className="flex items-baseline gap-1">
            {logoUrl ? (
              <Brand appName={appName} logoUrl={logoUrl} className="text-lg font-extrabold text-[#fafaf9]" />
            ) : (
              <span className="font-serif text-3xl font-normal tracking-tight text-[#fafaf9]">
                {appName}<span className="text-[#b49b67]">.</span>
              </span>
            )}
          </div>
          <p className="max-w-xs leading-relaxed text-stone-400">
            {hi
              ? "कई शहरों की स्वतंत्र दुकानों के लिए अपनी वेबसाइट, WhatsApp ऑर्डर और सीधा UPI — 0% कमीशन।"
              : "Independent digital storefronts, WhatsApp ordering, and direct UPI for local shops across cities — 0% commission."}
          </p>
          {supportEmail && (
            <a
              href={`mailto:${supportEmail}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#d8c49a] hover:text-[#fafaf9]"
            >
              <Mail className="size-3.5 text-[#b49b67]" />
              {supportEmail}
            </a>
          )}
        </div>

        <div className="lg:col-span-2">
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#b49b67]">{hi ? "शहर" : "Cities"}</p>
          <ul className="space-y-2.5 text-stone-400">
            {cities.length > 0 ? (
              cities.slice(0, 6).map((c) => (
                <li key={c}>
                  <Link prefetch={false} href={`/city/${categorySlug(c)}`} className="transition-colors hover:text-[#fafaf9]">
                    {c}
                  </Link>
                </li>
              ))
            ) : (
              <li>
                <Link prefetch={false} href="/bazaar" className="transition-colors hover:text-[#fafaf9]">
                  {hi ? "सभी शहर देखें" : "Explore all cities"}
                </Link>
              </li>
            )}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#b49b67]">{hi ? "खोजें" : "Explore"}</p>
          <ul className="space-y-2.5 text-stone-400">
            <li><Link prefetch={false} href="/bazaar" className="transition-colors hover:text-[#fafaf9]">{hi ? "बाज़ार" : "Bazaar"}</Link></li>
            <li><Link prefetch={false} href="/bazaar?deal=1" className="transition-colors hover:text-[#fafaf9]">{hi ? "टॉप ऑफ़र" : "Top Deals"}</Link></li>
            {categories.slice(0, 4).map((cat) => (
              <li key={cat.slug}>
                <Link prefetch={false} href={`/bazaar/${cat.slug}`} className="transition-colors hover:text-[#fafaf9]">
                  {cat.name}
                </Link>
              </li>
            ))}
            <li><Link prefetch={false} href="/sell" className="text-[#d8c49a] transition-colors hover:text-[#fafaf9]">{hi ? "दुकान जोड़ें" : "For Sellers"}</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-3">
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#b49b67]">{hi ? "कंपनी और नीतियाँ" : "Company"}</p>
          <ul className="space-y-2.5 text-stone-400">
            <li><Link prefetch={false} href="/about" className="transition-colors hover:text-[#fafaf9]">{hi ? "हमारे बारे में" : "About Us"}</Link></li>
            <li><Link prefetch={false} href="/contact" className="transition-colors hover:text-[#fafaf9]">{hi ? "संपर्क करें" : "Contact"}</Link></li>
            <li><Link prefetch={false} href="/terms" className="transition-colors hover:text-[#fafaf9]">{hi ? "नियम और शर्तें" : "Terms of Service"}</Link></li>
            <li><Link prefetch={false} href="/privacy" className="transition-colors hover:text-[#fafaf9]">{hi ? "गोपनीयता नीति" : "Privacy Policy"}</Link></li>
            <li><Link prefetch={false} href="/login" className="transition-colors hover:text-[#fafaf9]">{hi ? "सेलर लॉगिन" : "Seller Sign In"}</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-stone-800/80 px-4 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="me-1 text-[9px] font-semibold uppercase tracking-[0.24em] text-stone-500">Direct Payments</span>
            {["UPI", "GPay", "PhonePe", "Paytm", "COD"].map((m) => (
              <span key={m} className="rounded border border-stone-700 bg-white/[0.03] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-stone-300">
                {m}
              </span>
            ))}
          </div>
          <p className="text-[11px] tracking-wider text-stone-500">
            © {new Date().getFullYear()} {appName}. {hi ? "0% कमीशन · सीधा UPI" : "0% Commission · Direct UPI."}
          </p>
        </div>
      </div>
    </footer>
  );
}
