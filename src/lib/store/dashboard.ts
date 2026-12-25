import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export const productInclude = { category: { select: { id: true, name: true } } } satisfies Prisma.StoreProductInclude;
export const orderInclude = { items: { select: { id: true, productName: true, variant: true, quantity: true, price: true } } } satisfies Prisma.StoreOrderInclude;

/** Everything the Store page of a workspace shows: the latest 100 orders, totals over all of them */
export async function storeForDashboard(orgId: string) {
  const store = await db.store.findUnique({
    where: { orgId },
    include: {
      categories: { orderBy: { name: "asc" } },
      products: { orderBy: { createdAt: "desc" }, include: productInclude },
      orders: { orderBy: { createdAt: "desc" }, take: 100, include: orderInclude },
    },
  });
  if (!store) return null;
  const [orderCount, value] = await Promise.all([
    db.storeOrder.count({ where: { storeId: store.id } }),
    db.storeOrder.aggregate({ where: { storeId: store.id, status: { not: "CANCELLED" } }, _sum: { totalAmount: true } }),
  ]);
  return { ...store, orderCount, orderValue: value._sum.totalAmount ?? 0 };
}
