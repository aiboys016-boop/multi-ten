"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Package, Receipt, Search, Users } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiFetch } from "@/lib/client/api-client";
import { formatPrice } from "@/lib/store/format";
import { APP_NAV } from "./nav";

interface SearchResults {
  products: { id: string; name: string; price: number; currency: string }[];
  orders: { id: string; orderNumber: number; customerName: string | null; totalAmount: number; status: string }[];
  contacts: { id: string; name: string | null; phone: string }[];
}

const EMPTY: SearchResults = { products: [], orders: [], contacts: [] };

/** Shopify-style Ctrl+K / Cmd+K quick-jump search across pages, products, orders & contacts */
export function CommandSearch() {
  const t = useTranslations("nav");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>(EMPTY);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (!open || !q) {
      setResults(EMPTY);
      return;
    }
    const timer = setTimeout(async () => {
      setBusy(true);
      const res = await apiFetch<SearchResults>(`/api/search?q=${encodeURIComponent(q)}`);
      setResults(res.data ?? EMPTY);
      setBusy(false);
    }, 180);
    return () => clearTimeout(timer);
  }, [open, query]);

  function go(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  const q = query.trim().toLowerCase();
  const navMatches = APP_NAV.filter((item) => !q || t(item.labelKey).toLowerCase().includes(q));
  const hasAny = navMatches.length > 0 || results.products.length > 0 || results.orders.length > 0 || results.contacts.length > 0;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Quick search"
        className="flex h-9 items-center gap-2 rounded-md border bg-muted/40 px-2.5 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground sm:w-52"
      >
        <Search className="size-4 shrink-0" />
        <span className="hidden flex-1 truncate text-start sm:inline">Search...</span>
        <kbd className="hidden rounded border bg-background px-1.5 py-0.5 text-[11px] font-semibold sm:inline">Ctrl K</kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-lg">
          <DialogHeader className="sr-only">
            <DialogTitle>Quick search</DialogTitle>
          </DialogHeader>
          <div className="flex items-center gap-2.5 border-b px-4 py-3">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Jump to page, product, #order, or contact..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>

          <div className="max-h-80 space-y-3 overflow-y-auto p-3">
            {busy && <p className="px-2 text-xs text-muted-foreground">Searching...</p>}

            {results.orders.length > 0 && (
              <div>
                <p className="mb-1 px-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Orders</p>
                {results.orders.map((o) => (
                  <button key={o.id} type="button" onClick={() => go("/app/store")} className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-start text-sm hover:bg-muted">
                    <Receipt className="size-4 shrink-0 text-muted-foreground" />
                    <span className="font-semibold">#{o.orderNumber}</span>
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">{o.customerName || "Guest"}</span>
                    <span className="text-xs font-bold tabular-nums">{formatPrice(o.totalAmount, "INR")}</span>
                  </button>
                ))}
              </div>
            )}

            {results.products.length > 0 && (
              <div>
                <p className="mb-1 px-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Products</p>
                {results.products.map((p) => (
                  <button key={p.id} type="button" onClick={() => go("/app/store")} className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-start text-sm hover:bg-muted">
                    <Package className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                    <span className="text-xs font-bold tabular-nums">{formatPrice(p.price, p.currency)}</span>
                  </button>
                ))}
              </div>
            )}

            {results.contacts.length > 0 && (
              <div>
                <p className="mb-1 px-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Contacts</p>
                {results.contacts.map((c) => (
                  <button key={c.id} type="button" onClick={() => go(`/app/contacts/${c.id}`)} className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-start text-sm hover:bg-muted">
                    <Users className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate font-medium">{c.name || c.phone}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">{c.phone}</span>
                  </button>
                ))}
              </div>
            )}

            {navMatches.length > 0 && (
              <div>
                <p className="mb-1 px-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Pages</p>
                {navMatches.slice(0, 6).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button key={item.href} type="button" onClick={() => go(item.href)} className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-start text-sm hover:bg-muted">
                      <Icon className="size-4 shrink-0 text-muted-foreground" />
                      <span>{t(item.labelKey)}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {!hasAny && !busy && (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">No matches found.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
