import { describe, expect, it } from "vitest";
import { customerMessageLink, orderStatusLink } from "@/lib/store/order-text";
import { GIFT_WRAP_FEE_INR, giftWrapFee, orderSchema } from "@/lib/store/schema";
import type { Order } from "@/app/app/store/types";

const baseOrder: Order = {
  id: "ord_1",
  orderNumber: 42,
  totalAmount: 1299,
  status: "CONFIRMED",
  payment: "UNPAID",
  paymentRef: null,
  customerName: "Rahul Sharma",
  customerPhone: "9876543210",
  customerNote: null,
  createdAt: "2026-12-27T00:00:00.000Z",
  items: [{ id: "i1", productName: "Gold Pendant", quantity: 1, price: 1299, variant: null }],
};

const shopEn = {
  name: "Sona Mahal",
  slug: "sona-mahal",
  currency: "INR",
  language: "en",
  upiId: null,
  mapsUrl: "https://maps.app.goo.gl/sona123",
};

describe("gift wrap & printed card upsell", () => {
  it("charges server fee only for INR orders", () => {
    expect(giftWrapFee("INR")).toBe(GIFT_WRAP_FEE_INR);
    expect(giftWrapFee("USD")).toBe(0);
    expect(giftWrapFee("AED")).toBe(0);
  });

  it("validates optional giftWrap and giftMessage bounds on orderSchema", () => {
    const valid = orderSchema.safeParse({
      customerName: "Riya",
      customerPhone: "9876543210",
      giftWrap: true,
      giftMessage: "Happy Anniversary!",
      items: [{ productId: "p1", quantity: 1 }],
    });
    expect(valid.success).toBe(true);
    expect(valid.data?.giftWrap).toBe(true);
    expect(valid.data?.giftMessage).toBe("Happy Anniversary!");

    const tooLong = orderSchema.safeParse({
      customerName: "Riya",
      customerPhone: "9876543210",
      giftWrap: true,
      giftMessage: "x".repeat(121),
      items: [{ productId: "p1", quantity: 1 }],
    });
    expect(tooLong.success).toBe(false);
  });
});

describe("1-tap WhatsApp order status links", () => {
  it("builds EN/HI packed, shipped, and review links with safe mapsUrl", () => {
    const packed = orderStatusLink(baseOrder, shopEn, "packed");
    expect(packed).toContain("https://wa.me/919876543210?text=");
    expect(decodeURIComponent(packed!)).toContain("#42");
    expect(decodeURIComponent(packed!)).toContain("packed");

    const shipped = orderStatusLink(baseOrder, { ...shopEn, language: "hi" }, "shipped");
    expect(decodeURIComponent(shipped!)).toContain("नमस्ते Rahul जी");
    expect(decodeURIComponent(shipped!)).toContain("निकल चुका");

    const review = orderStatusLink(baseOrder, shopEn, "review");
    expect(decodeURIComponent(review!)).toContain("https://maps.app.goo.gl/sona123");

    // Non-https mapsUrl is stripped safely
    const unsafeReview = orderStatusLink(baseOrder, { ...shopEn, mapsUrl: "javascript:alert(1)" }, "review");
    expect(decodeURIComponent(unsafeReview!)).not.toContain("javascript:");
  });

  it("returns null for missing or invalid phone numbers", () => {
    expect(orderStatusLink({ ...baseOrder, customerPhone: null }, shopEn, "packed")).toBeNull();
    expect(orderStatusLink({ ...baseOrder, customerPhone: "123" }, shopEn, "shipped")).toBeNull();
  });
});

describe("1-tap WhatsApp customer retention links", () => {
  it("builds refill, review, and offer links normalizing 10-digit INR numbers", () => {
    const refill = customerMessageLink("98765 43210", shopEn, "https://digidukaan.app", "refill", "Verma Ji");
    expect(refill).toContain("https://wa.me/919876543210?text=");
    expect(decodeURIComponent(refill!)).toContain("restock");
    expect(decodeURIComponent(refill!)).toContain("https://digidukaan.app/store/sona-mahal");

    const offer = customerMessageLink("919876543210", { ...shopEn, language: "hi" }, "https://digidukaan.app/", "offer", "Suresh");
    expect(decodeURIComponent(offer!)).toContain("https://digidukaan.app/store/sona-mahal");
    expect(decodeURIComponent(offer!)).toContain("नया स्टॉक");

    const reviewNoMaps = customerMessageLink("919876543210", { ...shopEn, mapsUrl: null }, "https://digidukaan.app", "review", "Asha");
    expect(decodeURIComponent(reviewNoMaps!)).toContain("How did you like your last order");

    expect(customerMessageLink("", shopEn, "https://digidukaan.app", "refill", "Test")).toBeNull();
  });
});
