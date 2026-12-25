"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { LOCALE_COOKIE, LOCALE_NAMES, LOCALES } from "@/i18n/config";
import { cn } from "@/lib/utils";

function remember(locale: string) {
  // SameSite=None keeps the choice when the app is shown inside another site; it needs https
  const site = window.location.protocol === "https:" ? "SameSite=None; Secure; Partitioned" : "SameSite=Lax";
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; ${site}`;
}

/** Offers the other language in its own letters, so someone who can't read this one still finds it */
export function LanguageSwitch({ className }: { className?: string }) {
  const locale = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();

  function choose(next: string) {
    remember(next);
    start(() => router.refresh());
  }

  return LOCALES.filter((l) => l !== locale).map((l) => (
    <button key={l} type="button" lang={l} disabled={pending} onClick={() => choose(l)} className={cn("h-11 shrink-0 rounded-md px-2 text-base font-semibold underline-offset-4 hover:underline disabled:opacity-50", className)}>
      {LOCALE_NAMES[l]}
    </button>
  ));
}
