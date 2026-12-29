"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Check, Copy, Download, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { LanguageSwitch } from "@/components/language-switch";
import { Signboard } from "@/components/store/signboard";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCopy } from "@/lib/client/copy";
import { formatPrice } from "@/lib/store/format";
import { boardVars } from "@/lib/store/theme";
import { cleanPaymentRef, PAYMENT_REF } from "@/lib/store/upi";
import { cn } from "@/lib/utils";

interface Props {
  store: { name: string; slug: string; boardColor: string; currency: string };
  order: { id: string; number: number; amount: number; cancelled: boolean; payment: "UNPAID" | "CLAIMED" | "PAID"; paymentRef: string | null };
  /** `link` opens a UPI app; only business UPI IDs have one, because UPI apps refuse such links to a personal ID */
  upi: { id: string; qr: string; link: string | null; canSaveQr: boolean } | null;
}

/** The bill for one order, with the ways to pay it that UPI apps really accept */
export function PaySlip({ store, order, upi }: Props) {
  const t = useTranslations("shop.pay");
  const back = useTranslations("shop")("back");
  const router = useRouter();
  const amount = formatPrice(order.amount, store.currency);
  const [fixing, setFixing] = useState(false);
  const state = order.payment === "PAID" ? "paid" : order.cancelled ? "cancelled" : order.payment === "CLAIMED" ? "claimed" : upi ? "due" : "unavailable";

  // The shop confirms in its own time; look again when the buyer comes back to this page, and now and then
  useEffect(() => {
    if (state !== "claimed" && state !== "due") return;
    const look = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", look);
    const every = state === "claimed" ? setInterval(look, 20_000) : undefined;
    return () => {
      document.removeEventListener("visibilitychange", look);
      clearInterval(every);
    };
  }, [state, router]);

  return (
    <div className="min-h-dvh overflow-x-clip bg-muted pb-12" style={boardVars(store.boardColor)}>
      <Signboard name={store.name} color={store.boardColor} size="sm" />
      <div className="shutter h-3" aria-hidden />
      <div className="shutter-foot" aria-hidden />
      <main className="mx-auto max-w-md px-4 pt-7">
        <div className="slip-shadow">
          <div className="bg-white"><div className="slip-torn-top -translate-y-[6px]" /></div>
          <div className="bg-white px-5 pt-2 pb-5">
            <div className="flex items-end justify-between gap-3 border-b-2 border-foreground pb-3">
              <div className="min-w-0">
                <h1 className="truncate text-lg leading-tight font-bold">{t("title", { shop: store.name })}</h1>
                <p className="text-base text-muted-foreground">{t("forOrder", { number: order.number })}</p>
              </div>
              <p className={cn("narrow text-5xl leading-none font-extrabold tabular-nums", state === "cancelled" && "line-through opacity-50")}>{amount}</p>
            </div>

            {state === "paid" && <Result stamp={t("paid")} className="text-[#0c7a43]" text={t("paidText", { shop: store.name, amount })} />}
            {state === "cancelled" && <Result title={t("cancelled")} text={t("cancelledText")} />}
            {state === "unavailable" && <Result title={t("unavailable")} text={t("unavailableText")} />}
            {state === "claimed" && !fixing && (
              <>
                <Result stamp={t("claimedStamp")} className="text-[#a86400]" title={t("claimedTitle", { shop: store.name })} text={t("claimedText")} />
                <p className="mt-4 text-center text-base text-muted-foreground">
                  {order.paymentRef && <span className="block font-semibold break-all text-foreground">{t("claimedRef", { ref: order.paymentRef })}</span>}
                  <button type="button" onClick={() => setFixing(true)} className="h-11 font-semibold underline underline-offset-4">{order.paymentRef ? t("fixRef") : t("ref")}</button>
                </p>
              </>
            )}
            {state === "due" && upi && <Ways upi={upi} amount={amount} number={order.number} />}
            {(state === "due" || (state === "claimed" && fixing)) && (
              <Claim slug={store.slug} order={order} onDone={() => { setFixing(false); router.refresh(); }} />
            )}
          </div>
          <div className="bg-white"><div className="slip-torn-bottom translate-y-[6px]" /></div>
        </div>
        <div className="mt-6 flex items-center justify-center gap-4">
          <Link prefetch={false} href={`/store/${store.slug}`} className="flex h-11 items-center px-2 text-base font-semibold underline-offset-4 hover:underline">{back}</Link>
          <LanguageSwitch />
        </div>
      </main>
    </div>
  );
}

function Result({ stamp, title, text, className }: { stamp?: string; title?: string; text: string; className?: string }) {
  return (
    <div className="pt-7 text-center" role="status">
      {stamp && <p className={cn("stamp mx-auto mb-6 w-fit px-5 py-1.5 text-3xl leading-tight font-extrabold tracking-wide uppercase", className)}>{stamp}</p>}
      {title && <p className="text-xl leading-snug font-bold text-balance">{title}</p>}
      <p className="mt-1.5 text-base text-muted-foreground text-balance">{text}</p>
    </div>
  );
}

function Ways({ upi, amount, number }: { upi: NonNullable<Props["upi"]>; amount: string; number: number }) {
  const t = useTranslations("shop.pay");
  const { copied, copy } = useCopy();
  const steps = [t("step1"), t("step2"), t.rich("step3", { amount, b: (c) => <strong>{c}</strong> })];
  return (
    <>
      {upi.link && (
        <div className="pt-5">
          <a href={upi.link} className={cn(buttonVariants(), "h-13 w-full text-lg font-bold")}><Smartphone className="size-5" /> {t("openApp")}</a>
          <p className="mt-2 text-center text-[15px] text-muted-foreground">{t("openAppHint")}</p>
        </div>
      )}
      <div className="mt-5 flex items-center gap-3 rounded-md border-2 border-foreground ps-4 pe-1.5">
        <p className="min-w-0 flex-1 py-2.5">
          <span className="block text-sm leading-tight text-muted-foreground">{t("upiId")}</span>
          <span className="block text-lg leading-snug font-bold wrap-anywhere select-all">{upi.id.split("@")[0]}<wbr />@{upi.id.split("@")[1]}</span>
        </p>
        <Button variant={upi.link ? "outline" : "default"} className="h-12 min-w-28 text-base font-bold" onClick={async () => { if (!(await copy(upi.id))) toast.error(t("copyFailed")); }}>
          {copied ? <Check className="size-5" /> : <Copy className="size-5" />} <span aria-live="polite">{copied ? t("copied") : t("copy")}</span>
        </Button>
      </div>
      <ol className="mt-4 grid gap-2 text-base">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3"><span className="narrow w-4 shrink-0 text-xl leading-6 font-extrabold text-primary">{i + 1}</span><span>{s}</span></li>
        ))}
      </ol>
      <div className="mt-6 border-t border-dashed pt-5 text-center">
        <p className="text-lg font-bold">{t("scan")}</p>
        <p className="text-base text-muted-foreground">{t("scanHint")}</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- made for this order, inline */}
        <img src={upi.qr} alt={t("qrLabel", { amount, upiId: upi.id })} className="mx-auto mt-3 size-56" />
        {upi.canSaveQr && (
          <>
            <a href={upi.qr} download={`upi-order-${number}.png`} className="inline-flex h-11 items-center gap-2 text-base font-semibold underline-offset-4 hover:underline"><Download className="size-4" /> {t("saveQr")}</a>
            <p className="text-[15px] text-muted-foreground">{t("saveHint")}</p>
          </>
        )}
      </div>
    </>
  );
}

function Claim({ slug, order, onDone }: { slug: string; order: Props["order"]; onDone: () => void }) {
  const t = useTranslations("shop.pay");
  const locale = useLocale();
  const [ref, setRef] = useState(order.paymentRef ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function claim(e: React.FormEvent) {
    e.preventDefault();
    const clean = cleanPaymentRef(ref);
    if (clean && !PAYMENT_REF.test(clean)) return setError(t("refInvalid"));
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/store/${encodeURIComponent(slug)}/pay`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: order.id, ref: clean, language: locale }) });
      if (!res.ok) return setError((await res.json().catch(() => null))?.error ?? t("failed"));
      onDone();
    } catch {
      setError(t("failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={claim} className="mt-6 grid gap-3 border-t-2 border-foreground pt-5" noValidate>
      <div className="grid gap-2">
        <Label htmlFor="pay-ref" className="text-base">{t("ref")}</Label>
        <Input id="pay-ref" value={ref} onChange={(e) => setRef(e.target.value)} inputMode="numeric" autoComplete="off" maxLength={40} aria-describedby="pay-ref-hint" aria-invalid={!!error} className="h-12 bg-white text-lg tabular-nums" />
        <p id="pay-ref-hint" className="text-[15px] text-muted-foreground">{t("refHint")}</p>
      </div>
      {error && <p role="alert" className="rounded-md border border-amber-500/60 bg-amber-100 px-3 py-2 text-base text-amber-950">{error}</p>}
      <Button type="submit" disabled={busy} className="h-13 bg-[#0c7a43] text-lg font-bold text-white hover:bg-[#0a6637]">{busy ? t("claiming") : t("claim")}</Button>
    </form>
  );
}
