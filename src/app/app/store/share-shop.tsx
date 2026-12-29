"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy, Download, MessageCircle } from "lucide-react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCopy } from "@/lib/client/copy";
import { cn } from "@/lib/utils";

const W = 1200;
const H = 1600;

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Draws a print-ready Atelier counter standee poster (1200×1600 PNG, zero ugly URL clutter). */
async function drawPoster(canvas: HTMLCanvasElement, name: string, url: string, line: string, logoUrl?: string | null) {
  const c = canvas.getContext("2d");
  if (!c) return;
  const sans = getComputedStyle(document.body).fontFamily;
  const serif = `"Bodoni Moda", Georgia, "Times New Roman", serif`;
  await Promise.all([
    document.fonts.load(`400 72px "Bodoni Moda"`, name).catch(() => {}),
    document.fonts.load(`600 48px ${sans}`, line).catch(() => {}),
  ]);

  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, url, {
    width: 620,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#0c0a09", light: "#ffffff" },
  });

  // Obsidian ground with subtle warm champagne radial glow behind QR card
  c.fillStyle = "#0c0a09";
  c.fillRect(0, 0, W, H);
  const glow = c.createRadialGradient(W / 2, 760, 80, W / 2, 760, 620);
  glow.addColorStop(0, "rgba(180, 155, 103, 0.14)");
  glow.addColorStop(1, "rgba(12, 10, 9, 0)");
  c.fillStyle = glow;
  c.fillRect(0, 0, W, H);

  // Elegant double champagne-gold hairline frame
  c.strokeStyle = "rgba(180, 155, 103, 0.55)";
  c.lineWidth = 3;
  roundRect(c, 48, 48, W - 96, H - 96, 40);
  c.stroke();

  c.strokeStyle = "rgba(180, 155, 103, 0.22)";
  c.lineWidth = 1.5;
  roundRect(c, 68, 68, W - 136, H - 136, 30);
  c.stroke();

  c.textAlign = "center";
  c.textBaseline = "middle";

  // Optional circular shop logo emblem (clean, zero "OFFICIAL STORE" AI filler)
  let nameY = 276;
  const logo = logoUrl ? await loadImg(logoUrl) : null;
  if (logo) {
    const lr = 62;
    const ly = 212;
    c.save();
    c.beginPath();
    c.arc(W / 2, ly, lr + 5, 0, Math.PI * 2);
    c.fillStyle = "#fafaf9";
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = "#b49b67";
    c.stroke();
    c.beginPath();
    c.arc(W / 2, ly, lr, 0, Math.PI * 2);
    c.clip();
    const scale = Math.max((lr * 2) / logo.width, (lr * 2) / logo.height);
    const dw = logo.width * scale;
    const dh = logo.height * scale;
    c.drawImage(logo, W / 2 - dw / 2, ly - dh / 2, dw, dh);
    c.restore();
    nameY = 342;
  }

  // Crisp serif shop name (auto-fits width cleanly)
  let size = 84;
  do {
    size -= 2;
    c.font = `400 ${size}px ${serif}`;
  } while (size > 40 && c.measureText(name).width > W - 210);
  c.fillStyle = "#fafaf9";
  c.fillText(name, W / 2, nameY);

  // Minimal gold divider ornament
  const divY = nameY + 58;
  c.strokeStyle = "rgba(180, 155, 103, 0.55)";
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(W / 2 - 150, divY);
  c.lineTo(W / 2 - 18, divY);
  c.moveTo(W / 2 + 18, divY);
  c.lineTo(W / 2 + 150, divY);
  c.stroke();
  c.fillStyle = "#b49b67";
  c.save();
  c.translate(W / 2, divY);
  c.rotate(Math.PI / 4);
  c.fillRect(-5, -5, 10, 10);
  c.restore();

  // Pure white rounded QR frame with generous quiet zone for instant mobile scan
  const cardSize = 680;
  const cardX = (W - cardSize) / 2;
  const cardY = logo ? 464 : 408;
  c.save();
  c.shadowColor = "rgba(0, 0, 0, 0.45)";
  c.shadowBlur = 40;
  c.shadowOffsetY = 18;
  c.fillStyle = "#ffffff";
  roundRect(c, cardX, cardY, cardSize, cardSize, 40);
  c.fill();
  c.restore();
  c.strokeStyle = "rgba(180, 155, 103, 0.45)";
  c.lineWidth = 3;
  roundRect(c, cardX, cardY, cardSize, cardSize, 40);
  c.stroke();

  c.drawImage(qr, cardX + 30, cardY + 30, 620, 620);

  // Minimal clean CTA (zero filler lines, zero long URL)
  const ctaY = cardY + cardSize + 114;
  c.fillStyle = "#fafaf9";
  c.font = `600 54px ${serif}`;
  c.fillText(line, W / 2, ctaY);

  // Refined brand sign-off
  c.fillStyle = "rgba(216, 196, 154, 0.85)";
  c.font = `600 18px ${sans}`;
  c.fillText("P O W E R E D   B Y   D U K Z Y", W / 2, H - 122);
}

export function ShareShop({ name, url, logoUrl }: { name: string; color?: string; url: string; logoUrl?: string | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const t = useTranslations("counter.shareShop");
  const { copied, copy } = useCopy();
  const line = t("posterLine");
  useEffect(() => {
    if (canvas.current) void drawPoster(canvas.current, name, url, line, logoUrl);
  }, [name, url, line, logoUrl]);

  function download() {
    const fileSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "shop";
    canvas.current?.toBlob((blob) => {
      if (!blob) return void toast.error(t("saveFailed"));
      const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `${fileSlug}-qr-poster.png` });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }, "image/png");
  }

  return (
    <div className="grid gap-4 overflow-y-auto p-5">
      <canvas ref={canvas} width={W} height={H} className="mx-auto w-full max-w-72 rounded-2xl shadow-lg" role="img" aria-label={t("poster", { name })} />
      <p className="text-center text-sm text-muted-foreground">{t("print")}</p>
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
