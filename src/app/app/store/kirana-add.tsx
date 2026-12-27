"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/client/api-client";
import { KIRANA, KIRANA_GROUPS, type KiranaItem } from "@/lib/store/kirana";
import { cn } from "@/lib/utils";
import type { Category, Product } from "./types";

/** The ready-made grocery list: tick what the shop sells, one button puts all of it on the shelf */
export function KiranaAdd({ products, categories, language, price, onAdded }: { products: Product[]; categories: Category[]; language: string; price: (n: number) => string; onAdded: (made: Product[]) => void }) {
  const t = useTranslations("counter.kirana");
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [categoryId, setCategoryId] = useState("");
  const [saving, setSaving] = useState(false);

  const nameOf = (i: KiranaItem) => (language === "hi" ? i.hi : i.en);
  // What is already on the shelf is ticked and can't be added twice
  const have = useMemo(() => new Set(products.map((p) => p.name.trim().toLowerCase())), [products]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return KIRANA.map((item, index) => ({ item, index })).filter(({ item }) => (!group || item.group === group) && (!q || nameOf(item).toLowerCase().includes(q)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nameOf only follows `language`
  }, [query, group, language]);

  function toggle(index: number) {
    setPicked((now) => {
      const next = new Set(now);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  async function addAll() {
    if (!picked.size || saving) return;
    setSaving(true);
    const res = await apiFetch<{ products: Product[] }>("/api/store/products", {
      body: {
        items: [...picked].map((n) => {
          const item = KIRANA[n]!;
          return { name: nameOf(item), price: item.price, categoryId: categoryId || null };
        }),
      },
    });
    setSaving(false);
    if (!res.data) return toast.error(res.error);
    toast.success(t("addedToast", { count: res.data.products.length }));
    onAdded(res.data.products);
  }

  const chip = (on: boolean) => cn("h-9 shrink-0 rounded-md border-2 px-3 text-sm font-semibold transition-colors", on ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground/40");

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">{t("text")}</p>

      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("search")} aria-label={t("search")} className="h-11 bg-card ps-9 text-base" />
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label={t("groups")}>
        <button type="button" aria-pressed={!group} className={chip(!group)} onClick={() => setGroup(null)}>{t("all")}</button>
        {KIRANA_GROUPS.map((g) => (
          <button key={g.id} type="button" aria-pressed={group === g.id} className={chip(group === g.id)} onClick={() => setGroup(group === g.id ? null : g.id)}>
            {language === "hi" ? g.hi : g.en}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-md border-2 border-dashed px-4 py-8 text-center text-sm text-muted-foreground">{t("none")}</p>
      ) : (
        <ul className="grid gap-1.5">
          {visible.map(({ item, index }) => {
            const name = nameOf(item);
            const already = have.has(name.trim().toLowerCase());
            const on = picked.has(index);
            return (
              <li key={index}>
                <button
                  type="button"
                  disabled={already}
                  aria-pressed={on}
                  onClick={() => toggle(index)}
                  className={cn(
                    "flex h-11 w-full items-center justify-between gap-3 rounded-md border px-3 text-start transition-colors",
                    on ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground/40",
                    already && "cursor-default border-border bg-muted/50 text-muted-foreground opacity-70",
                  )}
                >
                  <span className="truncate text-[15px] font-semibold">{name}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="narrow text-[15px] font-bold tabular-nums">{price(item.price)}</span>
                    {already ? <span className="text-xs font-semibold">{t("already")}</span> : on ? <Check className="size-4" /> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="grid gap-2 border-t pt-4">
        <label className="grid gap-1.5 text-sm font-semibold">
          {t("category")}
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="h-11 rounded-md border border-input bg-transparent px-3 text-base font-normal">
            <option value="">{t("noCategory")}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <Button className="h-11 text-base font-bold" disabled={!picked.size || saving} onClick={() => void addAll()}>
          {saving ? t("adding") : picked.size ? t("addSelected", { count: picked.size }) : t("pick")}
        </Button>
      </div>
    </div>
  );
}
