"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { PublicStore } from "@/lib/store/public";
import type { OrderIssue } from "@/lib/store/schema";
import type { StoreProduct } from "./product-sheet";

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  image: string | null;
  variant: string | null;
  price: number;
  /** What the buyer saves per piece against the MRP */
  saving: number;
  quantity: number;
}

export interface Buyer {
  name: string;
  phone: string;
  note: string;
}

export const cartKey = (productId: string, variant: string | null) => `${productId}::${variant ?? ""}`;
export const savingOf = (p: Pick<StoreProduct, "price" | "compareAtPrice">) => (p.compareAtPrice && p.compareAtPrice > p.price ? p.compareAtPrice - p.price : 0);

/** The buyer's slip, kept on their phone so a closed tab doesn't lose it */
export function useCart(store: PublicStore) {
  const t = useTranslations("shop");
  const storageKey = `slip:${store.slug}`;
  const [items, setItems] = useState<CartItem[]>([]);
  const [buyer, setBuyer] = useState<Buyer>({ name: "", phone: "", note: "" });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // After the first paint: the server doesn't know what is on the phone
    const id = requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null") as { items?: CartItem[]; buyer?: Buyer } | null;
        const kept = (saved?.items ?? []).flatMap((i) => {
          // Only what the shop still sells, at today's price
          const p = store.products.find((x) => x.id === i.productId);
          if (!p || (p.variants.length ? !i.variant || !p.variants.includes(i.variant) : i.variant)) return [];
          return [{ ...i, name: p.name, image: p.images[0] ?? null, price: p.price, saving: savingOf(p) }];
        });
        if (kept.length) setItems((now) => (now.length ? now : kept));
        if (saved?.buyer) setBuyer(saved.buyer);
      } catch {
        // Private mode or old data: start with an empty slip
      }
      setLoaded(true);
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per visit; later price changes come from the checkout
  }, [storageKey]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ items, buyer }));
    } catch {
      // Storage full or blocked: the slip still works until the tab closes
    }
  }, [items, buyer, loaded, storageKey]);

  function add(p: StoreProduct, variant: string | null, quantity = 1) {
    const key = cartKey(p.id, variant);
    setItems((prev) => {
      // Counted stock: the slip can't ask for more than the shelf has
      const have = prev.filter((i) => i.productId === p.id).reduce((s, i) => s + i.quantity, 0);
      const room = p.stock === null ? 99 - have : Math.max(0, p.stock - have);
      const giving = Math.min(quantity, room);
      if (giving <= 0) return prev;
      const at = prev.findIndex((i) => i.key === key);
      if (at >= 0) return prev.map((i, n) => (n === at ? { ...i, quantity: Math.min(99, i.quantity + giving) } : i));
      return [...prev, { key, productId: p.id, name: p.name, image: p.images[0] ?? null, variant, price: p.price, saving: savingOf(p), quantity: giving }];
    });
  }

  const changeQty = (key: string, delta: number) =>
    setItems((prev) =>
      prev
        .map((i) => {
          if (i.key !== key) return i;
          if (delta > 0) {
            const p = store.products.find((x) => x.id === i.productId);
            const have = prev.filter((o) => o.productId === i.productId).reduce((s, o) => s + o.quantity, 0);
            if (p && p.stock !== null && have >= p.stock) return i;
            return { ...i, quantity: Math.min(99, i.quantity + delta) };
          }
          return { ...i, quantity: i.quantity + delta };
        })
        .filter((i) => i.quantity > 0),
    );

  /** Corrects the slip to what the shop really has; returns what changed, in words */
  function applyIssues(issues: OrderIssue[], price: (n: number) => string): string[] {
    let next = items;
    const messages: string[] = [];
    for (const issue of issues) {
      const key = cartKey(issue.productId, issue.variant);
      const item = next.find((i) => i.key === key);
      if (!item) continue;
      const label = item.variant ? `${item.name} (${item.variant})` : item.name;
      if (issue.reason === "price" && issue.price !== undefined) {
        const now = issue.price;
        next = next.map((i) => (i.key === key ? { ...i, price: now, saving: Math.max(0, i.price + i.saving - now) } : i));
        messages.push(t("nowCosts", { item: label, price: price(now) }));
      } else if (issue.reason === "stock") {
        // The shelf has fewer: keep as many as are left across this product's lines
        const left = issue.available ?? 0;
        const total = next.filter((i) => i.productId === issue.productId).reduce((s, i) => s + i.quantity, 0);
        if (total <= left) continue;
        if (left === 0) {
          next = next.filter((i) => i.productId !== issue.productId);
          messages.push(t("removed", { item: label }));
        } else {
          let budget = left;
          next = next
            .map((i) => {
              if (i.productId !== issue.productId) return i;
              const keep = Math.min(i.quantity, budget);
              budget -= keep;
              return { ...i, quantity: keep };
            })
            .filter((i) => i.quantity > 0);
          messages.push(t("onlyLeft", { item: label, count: left }));
        }
      } else {
        next = next.filter((i) => i.key !== key);
        messages.push(t("removed", { item: label }));
      }
    }
    setItems(next);
    return [...messages, next.length ? t("checkAgain") : t("nowEmpty")];
  }

  return {
    items,
    buyer,
    setBuyer,
    add,
    changeQty,
    applyIssues,
    clear: () => setItems([]),
    count: items.reduce((s, i) => s + i.quantity, 0),
    total: items.reduce((s, i) => s + i.price * i.quantity, 0),
    saving: items.reduce((s, i) => s + i.saving * i.quantity, 0),
  };
}

export type Cart = ReturnType<typeof useCart>;
