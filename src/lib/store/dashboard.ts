import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export const productInclude = { category: { select: { id: true, name: true } } } satisfies Prisma.StoreProductInclude;
export const orderInclude = { items: { select: { id: true, productName: true, variant: true, quantity: true, price: true } } } satisfies Prisma.StoreOrderInclude;

/** UTC timestamp corresponding to 00:00:00 local time in `timeZone` (defaults to Asia/Kolkata). */
export function startOfToday(timeZone = "Asia/Kolkata", now = new Date()): Date {
  let tz = timeZone || "Asia/Kolkata";
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: tz });
  } catch {
    tz = "Asia/Kolkata";
  }
  const dateParts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const g1 = (type: string) => Number(dateParts.find((p) => p.type === type)?.value ?? 0);
  const utcMidnight = Date.UTC(g1("year"), g1("month") - 1, g1("day"));
  const wallParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(utcMidnight));
  const g2 = (type: string) => Number(wallParts.find((p) => p.type === type)?.value ?? 0);
  const offsetMs = Date.UTC(g2("year"), g2("month") - 1, g2("day"), g2("hour"), g2("minute"), g2("second")) - utcMidnight;
  return new Date(utcMidnight - offsetMs);
}

/** Orders that count as real sales (excludes unconfirmed WhatsApp taps and cancelled orders). */
export const CONFIRMED_ORDER_STATUSES = ["CONFIRMED", "COMPLETED"] as const;

/** Everything the Store page of a workspace shows: the latest 100 orders, active order counts, and confirmed sales */
export async function storeForDashboard(orgId: string, timeZone = "Asia/Kolkata") {
  const store = await db.store.findUnique({
    where: { orgId },
    include: {
      categories: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }] },
      products: { orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], include: productInclude },
      orders: { orderBy: { createdAt: "desc" }, take: 100, include: orderInclude },
    },
  });
  if (!store) return null;
  const todayStart = startOfToday(timeZone);
  const confirmedWhere = { storeId: store.id, status: { in: [...CONFIRMED_ORDER_STATUSES] } };
  const [orderCount, value, todayCount, today] = await Promise.all([
    db.storeOrder.count({ where: { storeId: store.id, status: { not: "CANCELLED" } } }),
    db.storeOrder.aggregate({ where: confirmedWhere, _sum: { totalAmount: true } }),
    db.storeOrder.count({ where: { ...confirmedWhere, createdAt: { gte: todayStart } } }),
    db.storeOrder.aggregate({ where: { ...confirmedWhere, createdAt: { gte: todayStart } }, _sum: { totalAmount: true } }),
  ]);
  return {
    ...store,
    orderCount,
    orderValue: value._sum.totalAmount ?? 0,
    todayCount,
    todayValue: today._sum.totalAmount ?? 0,
  };
}
