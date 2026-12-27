"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { LocalTime } from "@/components/crm/local-time";

const minutesSince = (iso: string) => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));

/** "5 min ago" while an order is fresh, then its date */
export function OrderAge({ iso }: { iso: string }) {
  const t = useTranslations("counter");
  const [minutes, setMinutes] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setMinutes(minutesSince(iso));
    const first = setTimeout(tick);
    const every = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, [iso]);
  if (minutes !== null && minutes < 60) return <>{minutes < 1 ? t("justNow") : t("minutesAgo", { minutes })}</>;
  return <LocalTime iso={iso} options={{ day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }} />;
}
