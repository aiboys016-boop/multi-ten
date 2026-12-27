"use client";

import { useLocale } from "next-intl";
import { formatDate } from "./format";

/**
 * A date in the language the viewer chose (English: as their browser writes it) and time zone. The server renders it in its time zone and
 * the browser corrects it, so the (expected) difference must not count as a hydration error.
 */
export function LocalTime({ iso, options, className }: { iso: string | null | undefined; options?: Intl.DateTimeFormatOptions; className?: string }) {
  const locale = useLocale();
  if (!iso) return null;
  return (
    <time dateTime={iso} className={className} suppressHydrationWarning>
      {formatDate(iso, options, locale === "en" ? undefined : locale)}
    </time>
  );
}
