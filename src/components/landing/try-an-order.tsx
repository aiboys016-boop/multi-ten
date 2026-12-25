"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZES = ["UK 7", "UK 8", "UK 9", "UK 10"];

/** A playable order: pick a size as the customer, confirm it as the shopkeeper */
export function TryAnOrder() {
  const t = useTranslations("landing.try");
  const runner = useTranslations("landing")("runner");
  const [size, setSize] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  function restart() {
    setSize(null);
    setSent(false);
    setConfirmed(false);
  }

  const who = "text-lg font-bold";
  const hint = "mt-0.5 min-h-12 text-base text-muted-foreground";
  return (
    <div className="grid gap-10 lg:grid-cols-3 lg:gap-8">
      <section aria-label={t("customerLabel")}>
        <h3 className={who}>{t("customerTitle")}</h3>
        <p className={hint}>{t("customerText")}</p>
        <div className="mt-3 flex gap-4 border-t-4 border-foreground pt-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- small local file, already sized */}
          <img src="/demo/black-runner.jpg" alt={runner} className="h-44 w-32 shrink-0 rounded-sm object-cover" />
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="text-lg leading-tight font-semibold">Black Runner</p>
            <p className="narrow text-2xl font-extrabold">₹1,299</p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {SIZES.map((s) => (
                <button key={s} type="button" disabled={sent} aria-pressed={size === s} onClick={() => setSize(s)} className={cn("h-10 rounded border-2 text-[15px] font-semibold transition-[background-color,color,transform] active:scale-95", size === s ? "border-foreground bg-foreground text-background" : "bg-card hover:border-foreground/50")}>{s}</button>
              ))}
            </div>
          </div>
        </div>
        <button type="button" disabled={!size || sent} onClick={() => setSent(true)} className="mt-4 h-12 w-full rounded-md bg-[#0c7a43] text-base font-bold text-white transition-[opacity,transform] active:scale-[0.98] disabled:opacity-35">
          {sent ? t("sent") : t("send")}
        </button>
      </section>

      <section aria-label={t("whatsappLabel")} aria-live="polite">
        <h3 className={who}>{t("whatsappTitle")}</h3>
        <p className={hint}>{t("whatsappText")}</p>
        <div className="mt-3 flex min-h-64 flex-col justify-end border-t-4 border-foreground bg-[#ece5dc] p-4">
          {sent ? (
            <div className="slip-in max-w-[19rem] rounded-lg rounded-tl-none bg-white px-3 py-2 text-[15px] leading-snug text-[#111b21] shadow-sm">
              <p>{t.rich("message", { b: (c) => <strong>{c}</strong> })}</p>
              <p className="mt-2">1. Black Runner ({size}) × 1 = ₹1,299</p>
              <p className="mt-2 font-bold">{t("total", { total: "₹1,299" })}</p>
              <p>{t("name")}</p>
            </div>
          ) : (
            <p className="pb-24 text-center text-base text-[#5b5148]">{t("waiting")}</p>
          )}
        </div>
      </section>

      <section aria-label={t("counterLabel")} aria-live="polite">
        <h3 className={who}>{t("counterTitle")}</h3>
        <p className={hint}>{t("counterText")}</p>
        <div className="mt-3 border-t-4 border-foreground pt-4">
          {sent ? (
            <div className="slip-shadow slip-in">
              <div className="relative bg-white px-5 pt-4 pb-4">
                <div className="flex items-start justify-between">
                  <div><p className="text-lg leading-tight font-bold">{t("buyer")}</p><p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">#12</span> {t("justNow")}</p></div>
                  <p className="narrow text-2xl font-extrabold">₹1,299</p>
                </div>
                <p className="mt-3 border-t border-dashed pt-2 text-base"><strong>1×</strong> Black Runner<span className="text-muted-foreground">, {size}</span></p>
                <div className="mt-4 flex h-14 items-center justify-center">
                  {confirmed ? (
                    <p className="stamp px-4 py-1 text-2xl leading-none font-extrabold text-[#c4202f] uppercase">{t("confirmed")}</p>
                  ) : (
                    <button type="button" onClick={() => setConfirmed(true)} className="h-12 w-full rounded-md bg-foreground text-base font-bold text-background transition-transform active:scale-[0.98]">{t("confirm")}</button>
                  )}
                </div>
              </div>
              <div className="bg-white"><div className="slip-torn-bottom translate-y-[6px]" /></div>
            </div>
          ) : (
            <div className="flex min-h-44 items-center justify-center rounded-md border-2 border-dashed px-6 text-center text-base text-muted-foreground">{t("drops")}</div>
          )}
          {confirmed && <button type="button" onClick={restart} className="mt-5 inline-flex h-10 items-center gap-2 text-base font-semibold underline-offset-4 hover:underline"><RotateCcw className="size-4" /> {t("again")}</button>}
        </div>
      </section>
    </div>
  );
}
