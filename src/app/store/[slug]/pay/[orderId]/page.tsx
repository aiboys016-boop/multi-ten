import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import QRCode from "qrcode";
import { getEntitlements } from "@/lib/billing/entitlements";
import { db } from "@/lib/db";
import { SAVED_QR_LIMIT, upiUri } from "@/lib/store/upi";
import { shopTexts } from "@/lib/store/visitor";
import { PaySlip } from "./pay-slip";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Where a buyer pays one order. The link travels through chats, so it shows no name, number or address */
export default async function PayPage({ params }: { params: Promise<{ slug: string; orderId: string }> }) {
  const { slug, orderId } = await params;
  const order = await db.storeOrder.findFirst({
    where: { id: orderId, store: { slug } },
    select: { id: true, orderNumber: true, totalAmount: true, status: true, payment: true, paymentRef: true, store: { select: { orgId: true, isActive: true, name: true, slug: true, boardColor: true, currency: true, language: true, upiId: true, upiBusiness: true } } },
  });
  if (!order || !order.store.isActive || (await getEntitlements(order.store.orgId)).locked) notFound();
  const { upiId, upiBusiness, orgId: _orgId, isActive: _isActive, ...store } = order.store;
  const uri = upiId ? upiUri({ upiId, name: store.name, amount: order.totalAmount, note: `Order ${order.orderNumber}` }) : null;
  return (
    <NextIntlClientProvider {...await shopTexts(store.language)}>
      <PaySlip
        store={store}
        order={{ id: order.id, number: order.orderNumber, amount: order.totalAmount, cancelled: order.status === "CANCELLED", payment: order.payment, paymentRef: order.paymentRef }}
        upi={uri && upiId ? { id: upiId, qr: await QRCode.toDataURL(uri, { width: 640, margin: 2, errorCorrectionLevel: "M" }), link: upiBusiness ? uri : null, canSaveQr: order.totalAmount <= SAVED_QR_LIMIT } : null}
      />
    </NextIntlClientProvider>
  );
}
