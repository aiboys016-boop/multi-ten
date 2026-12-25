"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy, Download, MessageCircle } from "lucide-react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCopy } from "@/lib/client/copy";
import { boardOf } from "@/lib/store/theme";
import { cn } from "@/lib/utils";

const W = 900;
const H = 1200;

/** Draws the poster for the counter: the shop's board with a QR code that opens the shop */
async function drawPoster(canvas: HTMLCanvasElement, name: string, color: string, url: string, line: string) {
  const c = canvas.getContext("2d");
  if (!c) return;
  const board = boardOf(color);
  const font = getComputedStyle(document.body).fontFamily;
  await document.fonts.load(`800 80px ${font}`, name).catch(() => {});
  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, url, { width: 600, margin: 2, errorCorrectionLevel: "M" });

  c.fillStyle = board.board;
  c.fillRect(0, 0, W, H);
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  let size = 150;
  do c.font = `800 ${(size -= 4)}px ${font}`;
  while (size > 34 && c.measureText(name).width > W - 110);
  for (let d = Math.ceil(size * 0.05); d >= 0; d--) {
    c.fillStyle = d ? board.shade : board.ink;
    c.fillText(name, W / 2 + d, 200 + d);
  }
  c.fillStyle = "#fff";
  c.fillRect(W / 2 - 310, 270, 620, 620);
  c.drawImage(qr, W / 2 - 300, 280, 600, 600);
  c.fillStyle = board.ink;
  c.font = `700 62px ${font}`;
  c.fillText(line, W / 2, 1005);
  c.font = `500 34px ${font}`;
  c.fillText(url.replace(/^https?:\/\//, ""), W / 2, 1080, W - 80);
}

export function ShareShop({ name, color, url }: { name: string; color: string; url: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const t = useTranslations("counter.shareShop");
  const { copied, copy } = useCopy();
  const line = t("posterLine");
  useEffect(() => {
    if (canvas.current) void drawPoster(canvas.current, name, color, url, line);
  }, [name, color, url, line]);

  function download() {
    canvas.current?.toBlob((blob) => {
      if (!blob) return void toast.error(t("saveFailed"));
      const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "shop-qr-poster.png" });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    });
  }

  return (
    <div className="grid gap-4 overflow-y-auto p-5">
      <canvas ref={canvas} width={W} height={H} className="mx-auto w-full max-w-64 rounded-md" role="img" aria-label={t("poster", { name })} />
      <p className="text-center text-base text-muted-foreground">{t("print")}</p>
      <p className="rounded-md bg-muted px-3 py-2 text-center text-[15px] font-semibold break-all select-all">{url}</p>
      <div className="grid gap-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(`${t("message", { name })}\n${url}`)}`} target="_blank" rel="noreferrer" className={cn(buttonVariants(), "h-12 bg-[#0c7a43] text-base font-bold text-white hover:bg-[#0a6637]")}><MessageCircle className="size-5" /> {t("send")}</a>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="h-11 text-base" onClick={async () => { if (!(await copy(url))) toast.error(t("copyFailed")); }}>{copied ? <Check className="size-4 text-emerald-700" /> : <Copy className="size-4" />} {copied ? t("copied") : t("copy")}</Button>
          <Button variant="outline" className="h-11 text-base" onClick={download}><Download className="size-4" /> {t("save")}</Button>
        </div>
      </div>
    </div>
  );
}
