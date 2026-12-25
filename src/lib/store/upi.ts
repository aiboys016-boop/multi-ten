// Buyers pay the shop's own UPI ID straight away: no gateway, no commission. The money never passes
// through this app, so it can't see it arrive either (see StoreOrderPayment).

/** name@bank. An e-mail address has a dot after the @, a UPI ID never does */
export const UPI_ID = /^[a-z0-9._-]{2,100}@[a-z][a-z0-9]{1,30}$/;

export const cleanUpiId = (raw: string) => raw.replace(/\s+/g, "").toLowerCase();

/** Above this, UPI apps refuse a QR code picked from the gallery (scanning it live has no such limit) */
export const SAVED_QR_LIMIT = 2000;

/** What a UPI QR code holds. Without an amount it only opens the payee, to check whose ID it is */
export function upiUri(p: { upiId: string; name: string; amount?: number; note?: string }) {
  const parts = [`pa=${p.upiId}`, `pn=${encodeURIComponent(p.name)}`];
  if (p.amount) parts.push(`am=${p.amount.toFixed(2)}`);
  parts.push("cu=INR");
  if (p.note) parts.push(`tn=${encodeURIComponent(p.note)}`);
  return `upi://pay?${parts.join("&")}`;
}

/** The transaction number as typed or pasted: 12 digits (UTR), or an app's own longer ID */
export const cleanPaymentRef = (raw: string) => raw.replace(/[\s-]+/g, "").toUpperCase();
export const PAYMENT_REF = /^[A-Z0-9]{8,35}$/;

export const payPath = (slug: string, orderId: string) => `/store/${slug}/pay/${orderId}`;
