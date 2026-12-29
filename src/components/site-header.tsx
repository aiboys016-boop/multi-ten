"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MapPin, Menu, X } from "lucide-react";
import { Brand } from "@/components/brand";
import { LanguageSwitch } from "@/components/language-switch";
import { cn } from "@/lib/utils";

export const CITY_STORAGE_KEY = "dd_city";
export const CITY_CHANGE_EVENT = "dd_city_change";

export function readSavedCity(cities: string[]): string {
  if (typeof window === "undefined") return "ALL";
  const fromUrl = new URLSearchParams(window.location.search).get("city");
  let saved: string | null = null;
  try {
    saved = window.localStorage.getItem(CITY_STORAGE_KEY);
  } catch {
    saved = null;
  }
  const candidate = fromUrl ?? saved;
  if (!candidate || candidate === "ALL") return "ALL";
  return cities.find((c) => c.toLowerCase() === candidate.toLowerCase()) ?? "ALL";
}

export function saveCity(next: string, syncUrl = true) {
  try {
    if (next === "ALL") window.localStorage.removeItem(CITY_STORAGE_KEY);
    else window.localStorage.setItem(CITY_STORAGE_KEY, next);
  } catch {
    // Storage blocked
  }
  if (syncUrl && typeof window !== "undefined") {
    const sp = new URLSearchParams(window.location.search);
    if (next === "ALL") sp.delete("city");
    else sp.set("city", next);
    const qs = sp.toString();
    window.history.replaceState(null, "", qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CITY_CHANGE_EVENT));
}

export interface SiteHeaderProps {
  appName: string;
  logoUrl: string | null;
  hi?: boolean;
  signedIn?: boolean;
  cities?: string[];
  city?: string;
  onCityChange?: (city: string) => void;
  active?: "home" | "shops" | "deals" | "bazaar" | "sell";
}

/** Single shared persistent navbar across `/`, `/bazaar`, `/bazaar/[category]`, and `/sell` */
export function SiteHeader({
  appName,
  logoUrl,
  hi = false,
  signedIn,
  cities = [],
  city: controlledCity,
  onCityChange,
  active,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [localCity, setLocalCity] = useState("ALL");
  const [localSignedIn, setLocalSignedIn] = useState(false);

  const city = controlledCity ?? localCity;
  const isSignedIn = signedIn !== undefined ? signedIn : localSignedIn;

  useEffect(() => {
    if (signedIn !== undefined) return;
    setLocalSignedIn(/(?:^|;\s*)dd_signed_in=1(?:;|$)/.test(document.cookie));
  }, [signedIn]);

  useEffect(() => {
    if (controlledCity !== undefined) return;
    const sync = () => setLocalCity(readSavedCity(cities));
    sync();
    window.addEventListener(CITY_CHANGE_EVENT, sync);
    return () => window.removeEventListener(CITY_CHANGE_EVENT, sync);
  }, [cities, controlledCity]);

  function handleCityChange(next: string) {
    if (onCityChange) return onCityChange(next);
    setLocalCity(next);
    const onBazaar = pathname === "/bazaar";
    saveCity(next, onBazaar);
    if (!onBazaar && pathname !== "/") {
      const target = next === "ALL" ? "/bazaar" : `/bazaar?city=${encodeURIComponent(next)}`;
      router.push(target);
    }
  }

  const cityQs = city !== "ALL" ? `?city=${encodeURIComponent(city)}` : "";
  const resolvedActive =
    active ??
    (pathname === "/"
      ? "home"
      : pathname.startsWith("/sell")
        ? "sell"
        : pathname.startsWith("/bazaar")
          ? "bazaar"
          : undefined);

  const links: { key: NonNullable<SiteHeaderProps["active"]>; href: string; label: string }[] = [
    { key: "home", href: "/", label: hi ? "होम" : "Home" },
    { key: "shops", href: "/#local-shops", label: hi ? "दुकानें" : "Shops" },
    { key: "deals", href: `/bazaar${cityQs ? `${cityQs}&deal=1` : "?deal=1"}`, label: hi ? "ऑफ़र" : "Deals" },
    { key: "bazaar", href: `/bazaar${cityQs}`, label: hi ? "बाज़ार" : "Bazaar" },
    { key: "sell", href: "/sell", label: hi ? "दुकान जोड़ें" : "For Sellers" },
  ];

  return (
    <>
      <div className="flex h-8 items-center overflow-hidden bg-[#0c0a09] text-[#fafaf9]/90">
        <div className="animate-marquee flex whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.26em]">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0">
              {(hi
                ? ["0% कमीशन · सीधा UPI भुगतान", "हर दुकान की अपनी वेबसाइट", "सीधा WhatsApp ऑर्डर", "कोई ऐप डाउनलोड नहीं"]
                : ["0% Commission · Direct UPI Payments", "Standalone Websites for Local Shops", "Order Straight on WhatsApp", "No App Download Needed"]
              ).map((msg) => (
                <span key={msg} className="mx-8 inline-flex items-center gap-3">
                  <span className="size-1 rounded-full bg-[#b49b67]" aria-hidden />
                  {msg}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <header className="sticky top-0 z-30 border-b border-border bg-[#fafaf9]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[70px] max-w-6xl items-center gap-3 px-4 sm:gap-4 sm:px-6">
        <Link prefetch={false} href="/" className="min-w-0 shrink-0">
          {logoUrl ? (
            <Brand appName={appName} logoUrl={logoUrl} className="text-base font-extrabold tracking-tight sm:text-lg" />
          ) : (
            <span className="font-serif text-[25px] leading-none font-semibold tracking-tight text-[#0c0a09]">
              {appName}<span className="text-[#b49b67]">.</span>
            </span>
          )}
        </Link>

        {cities.length > 0 && (
          <label className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-semibold text-foreground transition-colors hover:border-foreground/40">
            <MapPin className="size-3.5 shrink-0 text-primary" />
            <select
              value={city}
              onChange={(e) => handleCityChange(e.target.value)}
              aria-label={hi ? "शहर चुनें" : "Select city"}
              className="max-w-28 bg-transparent outline-none sm:max-w-36"
            >
              <option value="ALL">{hi ? "सभी शहर" : "All Cities"}</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
        )}

        <nav className="hidden items-center gap-6 text-[11px] font-medium uppercase tracking-[0.2em] text-stone-500 lg:ms-5 lg:flex" aria-label="Main navigation">
          {links.map((item) => (
            <Link prefetch={false}
              key={item.key}
              href={item.href}
              aria-current={resolvedActive === item.key ? "page" : undefined}
              className={cn(
                "relative py-1 whitespace-nowrap transition-colors hover:text-[#0c0a09]",
                resolvedActive === item.key && "font-semibold text-[#0c0a09]",
              )}
            >
              {item.label}
              {resolvedActive === item.key && (
                <span className="absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-[#b49b67]" aria-hidden />
              )}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <LanguageSwitch className="hidden h-9 items-center px-2 text-xs sm:inline-flex sm:text-sm" />
          {isSignedIn ? (
            <Link prefetch={false}
              href="/app/store"
              className="hidden h-9 items-center rounded-full bg-[#0c0a09] px-5 text-[10px] font-semibold uppercase tracking-[0.2em] whitespace-nowrap text-[#fafaf9] transition-colors hover:bg-[#8a6f3f] sm:inline-flex"
            >
              {hi ? "डैशबोर्ड" : "Dashboard"}
            </Link>
          ) : (
            <Link prefetch={false}
              href="/login"
              title={hi ? "दुकानदार लॉगिन — ग्राहक बिना लॉगिन के ऑर्डर कर सकते हैं" : "Seller login — buyers can order without signing in"}
              className="hidden h-9 items-center rounded-full border border-[#d6cec2] bg-white px-4 text-[10px] font-semibold uppercase tracking-[0.18em] whitespace-nowrap text-stone-700 transition-colors hover:border-[#b49b67] hover:text-[#0c0a09] sm:inline-flex"
            >
              {hi ? "दुकानदार लॉगिन" : "Seller Login"}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="flex size-10 items-center justify-center rounded-full border border-border lg:hidden"
          >
            {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      <div className={cn("border-t border-border bg-[#fafaf9] lg:hidden", !menuOpen && "hidden")}>
        <nav className="mx-auto grid max-w-6xl gap-1 px-4 py-3 text-sm font-medium sm:px-6" aria-label="Mobile navigation">
          {links.map((item) => (
            <Link prefetch={false}
              key={item.key}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className={cn(
                "rounded-lg px-3 py-2.5 hover:bg-[#f3ede3]",
                resolvedActive === item.key && "bg-[#f3ede3] font-semibold text-[#0c0a09]",
              )}
            >
              {item.label}
            </Link>
          ))}
          <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <LanguageSwitch className="h-10 px-2 text-sm" />
            {isSignedIn ? (
              <Link prefetch={false} href="/app/store" onClick={() => setMenuOpen(false)} className="ms-auto inline-flex h-10 items-center rounded-full bg-[#0c0a09] px-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#fafaf9]">
                {hi ? "डैशबोर्ड" : "Dashboard"}
              </Link>
            ) : (
              <Link prefetch={false} href="/login" onClick={() => setMenuOpen(false)} className="ms-auto inline-flex h-10 items-center rounded-full border border-[#d6cec2] bg-white px-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-700">
                {hi ? "दुकानदार लॉगिन" : "Seller Login"}
              </Link>
            )}
          </div>
        </nav>
      </div>
    </header>
    </>
  );
}
