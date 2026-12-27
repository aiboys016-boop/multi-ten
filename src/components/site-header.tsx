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
  signedIn: boolean;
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

  const city = controlledCity ?? localCity;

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
    <header className="sticky top-0 z-30 border-b border-border bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-4 sm:px-6">
        <Link href="/" className="min-w-0 shrink-0">
          <Brand appName={appName} logoUrl={logoUrl} className="text-base font-extrabold tracking-tight sm:text-lg" />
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

        <nav className="hidden items-center gap-1 text-sm font-medium text-muted-foreground lg:ms-3 lg:flex" aria-label="Main navigation">
          {links.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              aria-current={resolvedActive === item.key ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-2 whitespace-nowrap transition-colors hover:bg-muted hover:text-foreground",
                resolvedActive === item.key && "bg-muted font-semibold text-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <LanguageSwitch className="hidden h-10 px-2 text-xs sm:inline-flex sm:text-sm" />
          {signedIn ? (
            <Link
              href="/app/store"
              className="hidden h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-opacity hover:opacity-90 sm:inline-flex"
            >
              {hi ? "डैशबोर्ड" : "Dashboard"}
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden h-10 items-center rounded-md px-3 text-sm font-semibold whitespace-nowrap text-foreground hover:bg-muted sm:inline-flex"
              >
                {hi ? "लॉगिन" : "Sign in"}
              </Link>
              <Link
                href="/sell"
                className="hidden h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-opacity hover:opacity-90 sm:inline-flex"
              >
                {hi ? "वेबसाइट बनाएँ" : "Create Shop"}
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="flex size-10 items-center justify-center rounded-md border border-border lg:hidden"
          >
            {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      <div className={cn("border-t border-border bg-white lg:hidden", !menuOpen && "hidden")}>
        <nav className="mx-auto grid max-w-6xl gap-1 px-4 py-3 text-sm font-semibold sm:px-6" aria-label="Mobile navigation">
          {links.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className={cn(
                "rounded-md px-3 py-2.5 hover:bg-muted",
                resolvedActive === item.key && "bg-muted text-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
          <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <LanguageSwitch className="h-10 px-2 text-sm" />
            {signedIn ? (
              <Link href="/app/store" onClick={() => setMenuOpen(false)} className="ms-auto inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground">
                {hi ? "डैशबोर्ड" : "Dashboard"}
              </Link>
            ) : (
              <div className="ms-auto flex gap-2">
                <Link href="/login" onClick={() => setMenuOpen(false)} className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold">
                  {hi ? "लॉगिन" : "Sign in"}
                </Link>
                <Link href="/sell" onClick={() => setMenuOpen(false)} className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground">
                  {hi ? "वेबसाइट बनाएँ" : "Create Shop"}
                </Link>
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
