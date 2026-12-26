/** Pure discount calculation shared by checkout and unit tests. Always leaves at least 1 unit payable. */
export function computeCouponDiscount(
  subtotal: number,
  coupon: { type: string; value: number; minOrder: number },
): number {
  if (subtotal <= 1 || subtotal < coupon.minOrder || coupon.value <= 0) return 0;
  const raw =
    coupon.type === "PERCENT"
      ? Math.round((subtotal * Math.min(coupon.value, 90)) / 100)
      : coupon.value;
  return Math.max(0, Math.min(raw, subtotal - 1));
}

export function normalizeCouponCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
}
