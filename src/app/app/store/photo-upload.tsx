"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { ImagePlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resolveDriveImage } from "@/lib/store/drive";
import { isSafeImageUrl } from "@/lib/store/schema";
import { cn } from "@/lib/utils";

const MAX_SIDE = 1000;

/** Phone photos are 4-10 MB: compress to WebP (~60-110 KB) so uploads and storefronts stay ultra-fast */
async function shrink(file: File): Promise<{ blob: Blob; filename: string }> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return { blob: file, filename: file.name };
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const webp = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.78));
    if (webp && webp.type === "image/webp") return { blob: webp, filename: "photo.webp" };
    // Fallback for browsers without WebP encode support
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const jpg = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.8));
    return jpg ? { blob: jpg, filename: "photo.jpg" } : { blob: file, filename: file.name };
  } catch {
    // Not readable here: the server checks the original
    return { blob: file, filename: file.name };
  }
}

/** Pick a photo from the phone or computer; `value` is its URL ("" = none) */
export function PhotoUpload({ label, value, onChange, onBusyChange, disabled }: { label: string; value: string; onChange: (url: string) => void; onBusyChange?: (busy: boolean) => void; disabled?: boolean }) {
  const t = useTranslations("counter.photo");
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkMode, setLinkMode] = useState(false);
  const [linkInput, setLinkInput] = useState("");

  function applyLink(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const resolved = resolveDriveImage(trimmed);
    if (!isSafeImageUrl(resolved)) {
      setError("Paste a valid https:// photo link or Google Drive share link.");
      return;
    }
    setError(null);
    setLinkInput("");
    onChange(resolved);
  }

  async function upload(file: File) {
    setError(null);
    setBusy(true);
    onBusyChange?.(true);
    try {
      const body = new FormData();
      const { blob, filename } = await shrink(file);
      body.append("file", blob, filename);
      const res = await fetch("/api/store/media", { method: "POST", body });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error ?? t("failed"));
      onChange(json.url);
    } catch (err) {
      setError(err instanceof TypeError ? t("offline") : (err as Error).message);
      setLinkMode(true);
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm leading-none font-medium">{label}</p>
      <div className="flex items-center gap-3">
        <label
          htmlFor={id}
          className={cn(
            "relative flex size-24 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-lg border border-dashed bg-muted/40 text-xs text-muted-foreground transition-colors focus-within:ring-3 focus-within:ring-ring/50 hover:border-primary hover:text-primary",
            (busy || disabled) && "pointer-events-none opacity-70",
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- uploaded or external photo */}
          {value ? <img src={value} alt="" className="absolute inset-0 h-full w-full object-cover" /> : !busy && <><ImagePlus className="size-5" /> {t("add")}</>}
          {busy && <span className="absolute inset-0 flex items-center justify-center bg-background/70"><Loader2 className="size-5 animate-spin" aria-label={t("uploading")} /></span>}
          <input
            id={id}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label={label}
            className="sr-only"
            disabled={busy || disabled}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void upload(file);
            }}
          />
        </label>
        {!disabled && (
          <div className="flex flex-col items-start gap-1 text-xs text-muted-foreground">
            {value ? (
              <>
                <span>{t("change")}</span>
                <Button type="button" variant="ghost" size="sm" className="-ms-2.5 text-destructive" onClick={() => onChange("")}>{t("remove")}</Button>
              </>
            ) : (
              <>
                <span>{t("take")}</span>
                {!linkMode && <Button type="button" variant="link" size="sm" className="px-0 text-xs" onClick={() => setLinkMode(true)}>{t("useLink")}</Button>}
              </>
            )}
          </div>
        )}
      </div>
      {linkMode && !value && (
        <div className="flex gap-2">
          <Input
            type="url"
            value={linkInput}
            placeholder="https://... or Google Drive share link"
            aria-label={t("link", { label })}
            onChange={(e) => setLinkInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink(linkInput);
              }
            }}
            onBlur={(e) => {
              if (e.target.value.trim()) applyLink(e.target.value);
            }}
          />
          <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={() => applyLink(linkInput)}>
            Use
          </Button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
