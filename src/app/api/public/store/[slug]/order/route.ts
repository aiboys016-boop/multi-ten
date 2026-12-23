import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const orderSchema = z.object({
  customerName: z.string().trim().min(1).max(80).optional().default(""),
  customerPhone: z.string().trim().min(8).max(20).optional().default(""),
  customerNote: z.string().trim().max(300).optional().default(""),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
        variant: z.string().trim().max(40).optional().nullable(),
      }),
    )
    .min(1)
    .max(50),
});

export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await ctx.params;
    const store = await db.store.findUnique({ where: { slug }, select: { id: true, orgId: true, name: true, currency: true, whatsappNumber: true, isActive: true } });
    if (!store || !store.isActive) {
      return NextResponse.json({ error: "Store not found or paused" }, { status: 404 });
    }
    const parsed = orderSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid cart" }, { status: 400 });
    }

    const productIds = [...new Set(parsed.data.items.map((i) => i.productId))];
    const products = await db.storeProduct.findMany({ where: { id: { in: productIds }, storeId: store.id, isAvailable: true } });
    const pMap = new Map(products.map((p) => [p.id, p]));

    const resolvedItems: { productId: string; name: string; variant: string | null; quantity: number; price: number }[] = [];
    let totalAmount = 0;
    for (const item of parsed.data.items) {
      const p = pMap.get(item.productId);
      if (!p) continue;
      totalAmount += p.price * item.quantity;
      resolvedItems.push({ productId: p.id, name: p.name, variant: item.variant || null, quantity: item.quantity, price: p.price });
    }
    if (!resolvedItems.length) {
      return NextResponse.json({ error: "Selected items are unavailable" }, { status: 400 });
    }

    const order = await db.storeOrder.create({
      data: {
        storeId: store.id,
        totalAmount,
        status: "SENT_TO_WHATSAPP",
        customerName: parsed.data.customerName || null,
        customerPhone: parsed.data.customerPhone || null,
        customerNote: parsed.data.customerNote || null,
        items: {
          create: resolvedItems.map((i) => ({
            productId: i.productId,
            variant: i.variant,
            quantity: i.quantity,
            price: i.price,
          })),
        },
      },
    });

    const cleanPhone = parsed.data.customerPhone.replace(/\D/g, "");
    if (cleanPhone.length >= 10) {
      const phoneE164 = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
      await db.contact
        .upsert({
          where: { orgId_phone: { orgId: store.orgId, phone: phoneE164 } },
          update: parsed.data.customerName ? { name: parsed.data.customerName } : {},
          create: {
            orgId: store.orgId,
            phone: phoneE164,
            name: parsed.data.customerName || `Store Customer ${phoneE164.slice(-4)}`,
            optedInAt: new Date(),
          },
        })
        .catch(() => { /* contact upsert never blocks order */ });
    }

    const sym = store.currency === "INR" ? "₹" : `${store.currency} `;
    const lines = [
      `Hi *${store.name}*! I'd like to place an order (*#${order.orderNumber}*):`,
      "",
      ...resolvedItems.map((i, idx) => `${idx + 1}. ${i.name}${i.variant ? ` (${i.variant})` : ""} × ${i.quantity} = ${sym}${i.price * i.quantity}`),
      "",
      `*Total: ${sym}${totalAmount}*`,
    ];
    if (parsed.data.customerName) lines.push(`Name: ${parsed.data.customerName}`);
    if (parsed.data.customerPhone) lines.push(`Phone: ${parsed.data.customerPhone}`);
    if (parsed.data.customerNote) lines.push(`Note: ${parsed.data.customerNote}`);

    const whatsappUrl = `https://wa.me/${store.whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
    return NextResponse.json({ orderId: order.id, orderNumber: order.orderNumber, totalAmount, whatsappUrl }, { status: 201 });
  } catch (err) {
    console.error("[public/store/order]", err);
    return NextResponse.json({ error: "Could not place order. Please try again." }, { status: 500 });
  }
}
