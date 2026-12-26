import { NextResponse } from "next/server";
import { requireApiOrg, route } from "@/lib/api";
import { db } from "@/lib/db";
import { orgDb } from "@/lib/tenancy";

/**
 * Org-scoped global search for the Ctrl+K Command Palette.
 * Returns up to 5 matching products, orders, and contacts for the current workspace.
 */
export const GET = route(async (req) => {
  const session = await requireApiOrg("AGENT");
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim();
  if (q.length < 1) {
    return NextResponse.json({ products: [], orders: [], contacts: [] });
  }

  const orgId = session.org.id;
  const tdb = orgDb(orgId);
  const orderNo = /^#?(\d+)$/.exec(q)?.[1];
  const parsedNo = orderNo ? Number.parseInt(orderNo, 10) : null;

  const [products, orders, contacts] = await Promise.all([
    db.storeProduct.findMany({
      where: {
        store: { orgId },
        name: { contains: q, mode: "insensitive" },
      },
      take: 5,
      select: { id: true, name: true, price: true, store: { select: { currency: true } } },
    }),
    db.storeOrder.findMany({
      where: {
        store: { orgId },
        OR: [
          ...(parsedNo !== null && Number.isSafeInteger(parsedNo) ? [{ orderNumber: parsedNo }] : []),
          { customerName: { contains: q, mode: "insensitive" } },
          { customerPhone: { contains: q } },
        ],
      },
      take: 5,
      orderBy: { createdAt: "desc" },
      select: { id: true, orderNumber: true, customerName: true, totalAmount: true, status: true },
    }),
    tdb.contact.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { phone: { contains: q } },
        ],
      },
      take: 5,
      select: { id: true, name: true, phone: true },
    }),
  ]);

  return NextResponse.json({
    products: products.map((p) => ({ id: p.id, name: p.name, price: p.price, currency: p.store.currency })),
    orders,
    contacts,
  });
});
