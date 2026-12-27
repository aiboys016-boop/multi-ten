import { db } from "@/lib/db";
import { orderInclude } from "./dashboard";

// Orders belong to a customer by phone number: buyers type it at checkout, and it is stored with
// the country code, the same way contacts are.
const WAITING = ["PENDING", "SENT_TO_WHATSAPP"] as const;

/** One customer's orders for their chat and contact page: the latest 10, and totals over all of them */
export async function customerShop(orgId: string, phone: string) {
  const store = await db.store.findUnique({ where: { orgId }, select: { id: true, name: true, slug: true, currency: true, language: true, upiId: true } });
  if (!store) return null;
  const where = { storeId: store.id, customerPhone: phone };
  const [orders, orderCount, value] = await Promise.all([
    db.storeOrder.findMany({ where, orderBy: { createdAt: "desc" }, take: 10, include: orderInclude }),
    db.storeOrder.count({ where: { ...where, status: { not: "CANCELLED" } } }),
    db.storeOrder.aggregate({ where: { ...where, status: { not: "CANCELLED" } }, _sum: { totalAmount: true } }),
  ]);
  const { name, slug, currency, language, upiId } = store;
  return { name, slug, currency, language, upiId, orders, orderCount, spent: value._sum.totalAmount ?? 0 };
}

export type CustomerTotals = { count: number; spent: number; waiting: number };

/** Orders per phone number for a page of contacts or chats; cancelled orders don't count */
export async function orderTotals(orgId: string, phones: string[]): Promise<{ currency: string | null; totals: Map<string, CustomerTotals> }> {
  const totals = new Map<string, CustomerTotals>();
  const store = await db.store.findUnique({ where: { orgId }, select: { id: true, currency: true } });
  if (!store) return { currency: null, totals };
  if (!phones.length) return { currency: store.currency, totals };
  const rows = await db.storeOrder.groupBy({
    by: ["customerPhone", "status"],
    where: { storeId: store.id, customerPhone: { in: phones }, status: { not: "CANCELLED" } },
    _count: { _all: true },
    _sum: { totalAmount: true },
  });
  for (const r of rows) {
    const t = totals.get(r.customerPhone!) ?? { count: 0, spent: 0, waiting: 0 };
    t.count += r._count._all;
    t.spent += r._sum.totalAmount ?? 0;
    if ((WAITING as readonly string[]).includes(r.status)) t.waiting += r._count._all;
    totals.set(r.customerPhone!, t);
  }
  return { currency: store.currency, totals };
}

/** Numbers that bought from the shop, or that have an order waiting; the latest 20,000 buyers */
export async function buyerPhones(storeId: string, orders: "any" | "new"): Promise<string[]> {
  const rows = await db.storeOrder.groupBy({
    by: ["customerPhone"],
    where: { storeId, customerPhone: { not: null }, status: orders === "new" ? { in: [...WAITING] } : { not: "CANCELLED" } },
    _max: { createdAt: true },
    orderBy: { _max: { createdAt: "desc" } },
    take: 20_000,
  });
  return rows.map((r) => r.customerPhone!);
}
