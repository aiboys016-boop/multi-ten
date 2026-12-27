"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, Check, CheckCheck, MessageCircle, ReceiptText, RotateCcw, Store } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZES = ["UK 7", "UK 8", "UK 9", "UK 10"];

/** Polished 3-step interactive preview: pick a size, watch the WhatsApp order arrive, confirm at the counter */
export function TryAnOrder() {
  const t = useTranslations("landing.try");
  const runner = useTranslations("landing")("runner");
  const [size, setSize] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const step = confirmed ? 4 : sent ? 3 : size ? 2 : 1;

  function restart() {
    setSize(null);
    setSent(false);
    setConfirmed(false);
  }

  const cardBase = "flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-300";
  const stepBadge = (active: boolean, done: boolean) =>
    cn(
      "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums transition-colors",
      done ? "bg-foreground text-background" : active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
    );

  return (
    <div className="grid gap-5 lg:grid-cols-3 lg:gap-6">
      {/* Step 1: Buyer Storefront */}
      <section aria-label={t("customerLabel")} className={cn(cardBase, !sent && "ring-1 ring-primary/15")}>
        <header className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className={stepBadge(step <= 2, sent)}>{sent ? <Check className="size-3.5" /> : "1"}</span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-foreground">{t("customerTitle")}</h3>
              <p className="truncate text-[11px] text-muted-foreground">{t("customerText")}</p>
            </div>
          </div>
          <Store className="size-4 shrink-0 text-muted-foreground" />
        </header>

        <div className="flex flex-1 flex-col p-4">
          <div className="overflow-hidden rounded-xl border border-border bg-background">
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element -- small local static asset */}
              <img src="/demo/black-runner.jpg" alt={runner} className="size-full object-cover" />
              <span className="absolute top-2.5 left-2.5 rounded-full bg-foreground/90 px-2.5 py-0.5 text-[11px] font-semibold text-background backdrop-blur-xs">
                −35%
              </span>
            </div>
            <div className="p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-bold text-foreground">Black Runner</p>
                <span className="text-[11px] font-semibold text-emerald-700">In stock</span>
              </div>
              <div className="mt-0.5 flex items-baseline gap-2 tabular-nums">
                <span className="text-lg font-extrabold text-foreground">₹1,299</span>
                <span className="text-xs text-muted-foreground line-through">₹1,999</span>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-1.5" role="group" aria-label="Select size">
                {SIZES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={sent}
                    aria-pressed={size === s}
                    onClick={() => setSize(s)}
                    className={cn(
                      "h-9 rounded-lg border text-xs font-semibold transition-all active:scale-95 disabled:cursor-not-allowed",
                      size === s
                        ? "border-foreground bg-foreground text-background shadow-xs"
                        : "border-border bg-background text-foreground hover:border-foreground/40 hover:bg-muted/50",
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!size || sent}
            onClick={() => setSent(true)}
            className={cn(
              "mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all active:scale-[0.98]",
              sent
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default"
                : size
                  ? "bg-[#0c7a43] text-white shadow-sm hover:bg-[#0a6637]"
                  : "bg-muted text-muted-foreground cursor-not-allowed",
            )}
          >
            {sent ? (
              <>
                <Check className="size-4" />
                {t("sent")}
              </>
            ) : (
              <>
                <MessageCircle className="size-4" />
                {t("send")}
                <ArrowRight className="size-3.5" />
              </>
            )}
          </button>
        </div>
      </section>

      {/* Step 2: Realistic WhatsApp Chat Preview */}
      <section aria-label={t("whatsappLabel")} className={cn(cardBase, sent && !confirmed && "ring-1 ring-[#0c7a43]/25")}>
        <header className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className={stepBadge(sent && !confirmed, confirmed)}>{confirmed ? <Check className="size-3.5" /> : "2"}</span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-foreground">{t("whatsappTitle")}</h3>
              <p className="truncate text-[11px] text-muted-foreground">{t("whatsappText")}</p>
            </div>
          </div>
          <MessageCircle className="size-4 shrink-0 text-[#0c7a43]" />
        </header>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-border">
            {/* Mock WhatsApp Header Bar */}
            <div className="flex items-center gap-2.5 bg-[#075E54] px-3.5 py-2.5 text-white">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold">
                SS
              </span>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-xs font-semibold">Sharma Shoes</p>
                <p className="flex items-center gap-1 text-[10px] text-emerald-100">
                  <span className="size-1.5 rounded-full bg-emerald-300" />
                  WhatsApp Business
                </p>
              </div>
            </div>

            {/* Chat Canvas */}
            <div
              className="flex flex-1 flex-col justify-center bg-[#efeae2] p-3.5"
              style={{ backgroundImage: "radial-gradient(rgba(15,23,42,0.05) 1px, transparent 1px)", backgroundSize: "14px 14px" }}
            >
              {sent ? (
                <div role="status" aria-live="polite" className="reveal ml-auto max-w-[92%] rounded-xl rounded-tr-xs bg-[#d9fdd3] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#111b21] shadow-xs">
                  <p>{t.rich("message", { b: (c) => <strong className="font-semibold">{c}</strong> })}</p>
                  <p className="mt-2 border-t border-black/10 pt-1.5 font-medium tabular-nums">
                    1. Black Runner ({size}) × 1 = ₹1,299
                  </p>
                  <p className="mt-1 font-bold tabular-nums">{t("total", { total: "₹1,299" })}</p>
                  <p className="text-xs text-[#111b21]/80">{t("name")}</p>
                  <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-[#4f5d66]">
                    <span>10:42 AM</span>
                    <CheckCheck className="size-3.5 text-[#53bdeb]" />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <span className="flex size-10 items-center justify-center rounded-full bg-white/80 text-[#667781] shadow-xs">
                    <MessageCircle className="size-5" />
                  </span>
                  <p className="max-w-[14rem] text-xs font-medium text-[#5b5148]">{t("waiting")}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Step 3: Shopkeeper Counter Dashboard Card */}
      <section aria-label={t("counterLabel")} className={cn(cardBase, sent && "ring-1 ring-primary/20")}>
        <header className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className={stepBadge(sent && !confirmed, confirmed)}>{confirmed ? <Check className="size-3.5" /> : "3"}</span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-foreground">{t("counterTitle")}</h3>
              <p className="truncate text-[11px] text-muted-foreground">{t("counterText")}</p>
            </div>
          </div>
          <ReceiptText className="size-4 shrink-0 text-primary" />
        </header>

        <div className="flex flex-1 flex-col justify-between p-4">
          {sent ? (
            <div className="reveal flex flex-1 flex-col justify-between rounded-xl border border-border bg-background p-4 shadow-xs">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] font-bold text-foreground">#12</span>
                      <span className="text-[11px] font-medium text-muted-foreground">{t("justNow")}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-foreground">{t("buyer")}</p>
                  </div>
                  <p className="text-lg font-extrabold tabular-nums text-foreground">₹1,299</p>
                </div>

                <div className="mt-4 flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element -- small local static asset */}
                  <img src="/demo/black-runner.jpg" alt="" className="size-11 shrink-0 rounded-md object-cover" />
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="truncate font-semibold text-foreground">Black Runner</p>
                    <p className="text-muted-foreground">1× · {size}</p>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                {confirmed ? (
                  <div className="flex flex-col gap-2">
                    <div role="status" aria-live="polite" className="flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 text-sm font-bold text-emerald-800">
                      <Check className="size-4" />
                      {t("confirmed")}
                    </div>
                    <button
                      type="button"
                      onClick={restart}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <RotateCcw className="size-3.5" />
                      {t("again")}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmed(true)}
                    className="h-11 w-full rounded-xl bg-foreground text-sm font-semibold text-background shadow-sm transition-all hover:bg-foreground/90 active:scale-[0.98]"
                  >
                    {t("confirm")}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-border bg-muted/25 px-5 py-12 text-center">
              <span className="flex size-10 items-center justify-center rounded-full border border-border bg-background text-muted-foreground">
                <ReceiptText className="size-5" />
              </span>
              <p className="max-w-[14rem] text-xs leading-relaxed text-muted-foreground">{t("drops")}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
