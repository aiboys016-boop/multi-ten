"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cleanUpiId, UPI_ID, upiUri } from "@/lib/store/upi";

/** The shop's UPI ID, with a code to scan: one wrong letter would send customers' money to a stranger */
export function UpiField({ value, business, shop, onChange, disabled }: { value: string; business: boolean; shop: string; onChange: (change: { upiId?: string; upiBusiness?: boolean }) => void; disabled?: boolean }) {
  const t = useTranslations("counter.form");
  const id = cleanUpiId(value);
  const valid = UPI_ID.test(id);
  const [left, setLeft] = useState(false);
  const [qr, setQr] = useState<{ of: string; src: string } | null>(null);

  useEffect(() => {
    if (!valid) return;
    let current = true;
    const wait = setTimeout(() => {
      void QRCode.toDataURL(upiUri({ upiId: id, name: shop }), { width: 320, margin: 2 }).then((src) => { if (current) setQr({ of: id, src }); });
    }, 400);
    return () => {
      current = false;
      clearTimeout(wait);
    };
  }, [id, valid, shop]);

  return (
    <div className="grid gap-2">
      <Label htmlFor="st-upi" className="text-base">{t("upi")}</Label>
      <Input id="st-upi" value={value} onChange={(e) => onChange({ upiId: e.target.value })} onBlur={() => setLeft(true)} placeholder={t("upiPlaceholder")} autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={120} aria-describedby="st-upi-help" aria-invalid={left && !!id && !valid} className="h-11 bg-card text-base" disabled={disabled} />
      <p id="st-upi-help" className="text-sm text-muted-foreground">{left && id && !valid ? <span className="font-semibold text-destructive">{t("upiInvalid")}</span> : t("upiHint")}</p>
      {valid && (
        <div className="grid gap-4 rounded-md border bg-card p-4">
          <div className="flex items-center gap-4">
            <span className="size-28 shrink-0 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element -- drawn here, inline */}
              {qr?.of === id && <img src={qr.src} alt={t("upiQr")} className="size-28" />}
            </span>
            <p className="text-base font-semibold text-balance">{t("upiCheck")}</p>
          </div>
          <label className="flex items-start gap-3">
            <Switch checked={business} onCheckedChange={(on) => onChange({ upiBusiness: on })} disabled={disabled} className="mt-1" />
            <span className="text-base font-semibold">{t("upiBusiness")}<span className="block text-sm font-normal text-muted-foreground">{t("upiBusinessHint")}</span></span>
          </label>
          <p className="border-t border-dashed pt-3 text-sm text-muted-foreground">{t("upiConfirm")}</p>
        </div>
      )}
    </div>
  );
}
