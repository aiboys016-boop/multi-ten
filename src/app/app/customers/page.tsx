import type { Metadata } from "next";
import Link from "next/link";
import { getLocale } from "next-intl/server";
import { RefreshCw, Search, ShoppingBag, Star, Tag, Users, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { requireOrg } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { formatPrice } from "@/lib/store/format";
import { customerMessageLink } from "@/lib/store/order-text";

export const metadata: Metadata = { title: "Customers" };

interface BuyerRow {
  key: string;
  phone: string;
  name: string;
  activeOrders: number;
  cancelledOrders: number;
  totalSpent: number;
  lastOrderAt: Date;
}

function normalizePhoneDigits(raw: string, currency: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10 && currency === "INR") return `91${digits}`;
  return digits;
}

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [session, locale, sp] = await Promise.all([requireOrg(), getLocale(), searchParams]);
  const origin = env().APP_URL.replace(/\/$/, "");
  const rawQuery = (sp.q ?? "").trim();
  const qLower = rawQuery.toLowerCase();
  const qDigits = rawQuery.replace(/\D/g, "");

  const dateFmt = new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: session.org.timezone,
  });

  const store = await db.store.findUnique({
    where: { orgId: session.org.id },
    select: { id: true, name: true, slug: true, currency: true, language: true, mapsUrl: true },
  });

  if (!store) {
    return (
      <div className="grid gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
          <p className="text-sm text-muted-foreground">Repeat buyers from your storefront orders appear here automatically.</p>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <Users className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Set up your shop first to start receiving orders and customer history.</p>
            <Link prefetch={false} href="/app/store" className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              Open Store Setup
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Derived straight from StoreOrder (no heavy CRM Contact table required on Cloudflare Free)
  const orders = await db.storeOrder.findMany({
    where: { storeId: store.id },
    orderBy: { createdAt: "desc" },
    take: 500,
    select: { id: true, customerName: true, customerPhone: true, totalAmount: true, status: true, createdAt: true },
  });

  const byKey = new Map<string, BuyerRow>();
  for (const o of orders) {
    const cleanPhone = normalizePhoneDigits(o.customerPhone ?? "", store.currency);
    const cleanName = o.customerName?.trim() || "Customer";
    // Empty-phone orders stay isolated by order ID so unrelated buyers never merge into fake repeat buyers
    const key = cleanPhone ? `p:${cleanPhone}` : `o:${o.id}`;
    const current = byKey.get(key);
    const counted = o.status !== "CANCELLED";
    if (!current) {
      byKey.set(key, {
        key,
        phone: cleanPhone,
        name: cleanName,
        activeOrders: counted ? 1 : 0,
        cancelledOrders: counted ? 0 : 1,
        totalSpent: counted ? o.totalAmount : 0,
        lastOrderAt: o.createdAt,
      });
    } else {
      if (counted) {
        current.activeOrders += 1;
        current.totalSpent += o.totalAmount;
      } else {
        current.cancelledOrders += 1;
      }
      if (o.createdAt > current.lastOrderAt) {
        current.lastOrderAt = o.createdAt;
        if (o.customerName?.trim()) current.name = cleanName;
      }
    }
  }

  const allBuyers = [...byKey.values()].sort((a, b) => b.lastOrderAt.getTime() - a.lastOrderAt.getTime());
  const buyers = rawQuery
    ? allBuyers.filter((b) => b.name.toLowerCase().includes(qLower) || (qDigits.length > 0 && b.phone.includes(qDigits)))
    : allBuyers;
  const repeatCount = allBuyers.filter((b) => b.activeOrders >= 2).length;
  const totalRevenue = allBuyers.reduce((sum, b) => sum + b.totalSpent, 0);
  const capped = orders.length === 500;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
          <p className="text-sm text-muted-foreground">
            {capped ? "Showing buyers across your latest 500 storefront orders." : "Built automatically from your storefront orders — zero extra CRM setup."}
            {!store.mapsUrl && (
              <>
                {" "}
                <Link prefetch={false} href="/app/store?setup=1" className="font-medium text-primary underline-offset-4 hover:underline">
                  Add your Google Maps link
                </Link>{" "}
                so Review buttons open it directly.
              </>
            )}
          </p>
        </div>
        <Link prefetch={false}
          href="/app/store"
          className="inline-flex h-10 items-center gap-2 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted"
        >
          <ShoppingBag className="size-4" />
          View Orders
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="min-w-0">
          <CardHeader className="pb-2">
            <CardDescription>{capped ? "Buyers (latest 500 orders)" : "Total Buyers"}</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{allBuyers.length.toLocaleString("en-IN")}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Repeat Buyers (2+ completed/active)</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{repeatCount.toLocaleString("en-IN")}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{capped ? "Spend (latest 500 orders)" : "Total Spend"}</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatPrice(totalRevenue, store.currency)}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <form action="/app/customers" className="flex max-w-md flex-wrap gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input key={rawQuery} name="q" defaultValue={rawQuery} placeholder="Search name or phone..." className="ps-9" aria-label="Search customers" />
        </div>
        <Button type="submit" variant="outline">Search</Button>
        {rawQuery && (
          <Link prefetch={false} href="/app/customers" className="inline-flex h-9 items-center gap-1 rounded-md border px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="size-3.5" />
            Clear
          </Link>
        )}
      </form>

      <Card className="min-w-0 py-0">
        <CardContent className="relative overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-start text-xs text-muted-foreground">
                <th className="px-4 py-3 text-start font-medium">Buyer</th>
                <th className="px-4 py-3 text-start font-medium">Phone</th>
                <th className="px-4 py-3 text-end font-medium">Orders</th>
                <th className="px-4 py-3 text-end font-medium">Total Spent</th>
                <th className="px-4 py-3 text-start font-medium">Last Order</th>
                <th className="px-4 py-3 text-end font-medium">WhatsApp</th>
              </tr>
            </thead>
            <tbody>
              {buyers.map((b) => {
                const refillUrl = customerMessageLink(b.phone, store, origin, "refill", b.name);
                const reviewUrl = customerMessageLink(b.phone, store, origin, "review", b.name);
                const offerUrl = customerMessageLink(b.phone, store, origin, "offer", b.name);
                return (
                  <tr key={b.key} className="border-b last:border-0 hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{b.name}</span>
                        {b.activeOrders >= 2 && <Badge variant="secondary">Repeat</Badge>}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">{b.phone ? `+${b.phone}` : "—"}</td>
                    <td className="px-4 py-3 text-end tabular-nums">
                      {b.activeOrders}
                      {b.cancelledOrders > 0 && <span className="ms-1 text-xs text-muted-foreground">({b.cancelledOrders} canc.)</span>}
                    </td>
                    <td className="px-4 py-3 text-end font-medium tabular-nums">{formatPrice(b.totalSpent, store.currency)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">{dateFmt.format(b.lastOrderAt)}</td>
                    <td className="px-4 py-3 text-end">
                      {refillUrl || reviewUrl || offerUrl ? (
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {refillUrl && (
                            <a
                              href={refillUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Send refill reminder to ${b.name} on WhatsApp`}
                              className="inline-flex h-9 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                            >
                              <RefreshCw className="size-3.5" />
                              Refill
                            </a>
                          )}
                          {reviewUrl && (
                            <a
                              href={reviewUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Ask ${b.name} for a review on WhatsApp`}
                              className="inline-flex h-9 items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                            >
                              <Star className="size-3.5" />
                              Review
                            </a>
                          )}
                          {offerUrl && (
                            <a
                              href={offerUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Send store offer link to ${b.name} on WhatsApp`}
                              className="inline-flex h-9 items-center gap-1 rounded-md border border-border bg-background px-2.5 text-xs font-semibold text-foreground hover:bg-muted"
                            >
                              <Tag className="size-3.5 text-primary" />
                              Offer
                            </a>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {buyers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    {rawQuery ? "No buyers match your search." : "No orders yet — once buyers order on WhatsApp, they will appear here."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
