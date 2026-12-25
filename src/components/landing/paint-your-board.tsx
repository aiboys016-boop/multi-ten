"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Signboard } from "@/components/store/signboard";
import { BOARD_COLORS, BOARDS, boardVars, DEFAULT_BOARD, DRAFT_SHOP_KEY, type BoardColor } from "@/lib/store/theme";
import { cn } from "@/lib/utils";

const SHELF = [
  { src: "/demo/black-runner.jpg", price: "₹1,299", mrp: "₹1,999", alt: "runner" },
  { src: "/demo/kolhapuri.jpg", price: "₹749", mrp: "₹999", alt: "kolhapuri" },
  { src: "/demo/white-sneaker.jpg", price: "₹999", mrp: "₹1,499", alt: "sneaker" },
] as const;

/** The top of the landing page: visitors letter their own shop's board and it goes up as they type */
export function PaintYourBoard({ demoHref }: { demoHref: string | null }) {
  const t = useTranslations("landing");
  const board = useTranslations("board");
  const [name, setName] = useState("");
  const [color, setColor] = useState<BoardColor>(DEFAULT_BOARD);
  const input = useRef<HTMLInputElement>(null);
  const shop = name.trim();

  // Picked up again when the workspace and the shop are created
  function keep() {
    try {
      localStorage.setItem(DRAFT_SHOP_KEY, JSON.stringify({ name: shop, color }));
    } catch {
      // Blocked storage: they type the name once more
    }
  }

  return (
    <section style={boardVars(color)}>
      <div onClick={() => input.current?.focus()} className="cursor-text">
        <Signboard name={shop || t("boardPlaceholder")} color={color} className="py-6 sm:px-10 sm:py-8" />
      </div>
      <div className="shutter h-5" aria-hidden />
      <div className="shutter-foot" aria-hidden />

      <div className="relative overflow-clip">
        <div className="absolute inset-0 z-10 shutter-up" aria-hidden>
          <div className="shutter h-[calc(100%-16px)]" />
          <div className="shutter-foot" />
        </div>
        <div className="mx-auto grid max-w-6xl items-end gap-10 px-4 pt-9 pb-14 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:pt-12">
          <div>
            <h1 className="text-4xl leading-[1.08] font-extrabold text-balance sm:text-5xl">{t("title")}</h1>
            <p className="mt-3 max-w-md text-lg leading-relaxed text-muted-foreground">{t("text")}</p>

            <label htmlFor="paint-name" className="mt-7 block text-base font-semibold">{t("nameLabel")}</label>
            <input
              ref={input}
              id="paint-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              placeholder={t("namePlaceholder")}
              autoComplete="organization"
              className="mt-2 h-14 w-full rounded-md border-2 border-foreground/70 bg-card px-4 text-xl font-semibold transition-[border-color,box-shadow] outline-none placeholder:font-normal focus:border-primary focus:ring-4 focus:ring-primary/20"
            />
            <div className="mt-4 flex flex-wrap items-center gap-2.5" role="radiogroup" aria-label={board("colour")}>
              {BOARD_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={color === c}
                  aria-label={board(c)}
                  onClick={() => setColor(c)}
                  className={cn("size-11 rounded-md text-xl leading-none font-extrabold transition-transform hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-95", color === c && "outline-3 outline-offset-2 outline-foreground")}
                  style={{ background: BOARDS[c].board, color: BOARDS[c].ink, textShadow: `1.5px 1.5px 0 ${BOARDS[c].shade}` }}
                >
                  {([...(shop || "A")][0] ?? "A").toUpperCase()}
                </button>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/register" onClick={keep} className="group inline-flex min-h-14 max-w-full items-center gap-2 rounded-md bg-primary px-6 py-2 text-lg font-bold text-primary-foreground transition-transform active:scale-[0.98]">
                <span className="min-w-0 truncate">{shop ? t("open", { shop }) : t("openMine")}</span>
                <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />
              </Link>
              {demoHref && <Link href={demoHref} className="text-lg font-semibold underline decoration-2 underline-offset-4">{t("walkIn")}</Link>}
            </div>
          </div>

          <ul className="grid grid-cols-3 gap-2 sm:gap-3" aria-label={t("examples")}>
            {SHELF.map((p, i) => (
              <li key={p.src} className={cn("relative", i === 1 && "lg:-translate-y-6")}>
                {/* eslint-disable-next-line @next/next/no-img-element -- small local file, already sized */}
                <img src={p.src} alt={t(p.alt)} className="aspect-[3/4] w-full rounded-sm object-cover" />
                <span className="absolute start-1.5 bottom-1.5 drop-shadow-md sm:start-2.5 sm:bottom-2.5">
                  <span className="price-tag flex items-baseline gap-1.5 tabular-nums">
                    <span className="narrow text-lg font-extrabold sm:text-2xl">{p.price}</span>
                    <s className="narrow text-sm text-muted-foreground max-sm:hidden">{p.mrp}</s>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
