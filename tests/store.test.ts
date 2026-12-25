import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Order } from "@/app/app/store/types";
import { db } from "@/lib/db";
import { orderMessage } from "@/lib/store/order-text";
import { contactWhere } from "@/lib/crm/contacts";
import { orgDb } from "@/lib/tenancy";
import { customerShop, orderTotals } from "@/lib/store/customers";
import { imageTypeOf, readStoreImage } from "@/lib/storage";
import { storePhone } from "@/lib/store/schema";

// Signed in as the owner of `org`; the public checkout needs no session
let org: { id: string; name: string; slug: string };
vi.mock("next/cache", () => ({ revalidateTag: () => {}, unstable_cache: (fn: unknown) => fn }));
vi.mock("@/lib/auth/session", () => ({ roleAtLeast: () => true, getSession: async () => ({ user: { id: "u", emailVerifiedAt: new Date() }, org, role: "OWNER" }) }));

import { POST as claimPayment } from "@/app/api/public/store/[slug]/pay/route";
import { PATCH as moveOrder } from "@/app/api/store/orders/route";
import { POST as checkout } from "@/app/api/public/store/[slug]/order/route";
import { DELETE as deleteCategory, POST as addCategory } from "@/app/api/store/categories/route";
import { POST as upload } from "@/app/api/store/media/route";
import { DELETE as deleteProduct, PATCH as editProduct, POST as addProduct } from "@/app/api/store/products/route";
import { PUT as saveStore } from "@/app/api/store/route";
import { getPublicStore } from "@/lib/store/public";

const stamp = Date.now();
const slug = `shop-${stamp}`;
let other: { id: string };
let otherCategory: string;
let ip = 0;

const request = (method: string, body?: unknown, query = "") => new NextRequest(`http://localhost/api${query}`, { method, body: body === undefined ? undefined : JSON.stringify(body) });
const call = async (res: Response | Promise<Response>) => ({ status: (await res).status, json: await (await res).json() });
const product = async (data: object) => (await call(addProduct(request("POST", { name: "Shoe", price: 1000, ...data }), undefined))).json.product as { id: string };
/** A checkout from its own address, so the per-address limit doesn't join unrelated tests */
const order = (data: object, from = `10.0.0.${++ip}`) => {
  const req = new NextRequest("http://localhost/api", { method: "POST", headers: { "x-forwarded-for": from }, body: JSON.stringify({ customerName: "Rahul", customerPhone: `98${String(10_000_000 + ip)}`, ...data }) });
  return call(checkout(req, { params: Promise.resolve({ slug }) }));
};

beforeAll(async () => {
  org = await db.organization.create({ data: { name: "Shop", slug: `store-a-${stamp}` } });
  other = await db.organization.create({ data: { name: "Other", slug: `store-b-${stamp}` } });
  const otherStore = await db.store.create({ data: { orgId: other.id, name: "Other", slug: `other-${stamp}`, whatsappNumber: "919876500000" } });
  otherCategory = (await db.storeCategory.create({ data: { storeId: otherStore.id, name: "Private", slug: "private" } })).id;
  const saved = await call(saveStore(request("PUT", { name: "Shop", slug, whatsappNumber: "98765 43210", currency: "INR" }), undefined));
  expect(saved.status).toBe(200);
});
beforeEach(async () => {
  await db.organization.update({ where: { id: org.id }, data: { suspendedAt: null } });
  await db.store.update({ where: { orgId: org.id }, data: { isActive: true } });
});
afterAll(async () => {
  await db.organization.deleteMany({ where: { id: { in: [org.id, other.id] } } });
  await db.$disconnect();
});

describe("phone numbers", () => {
  it("adds 91 to Indian numbers and refuses broken ones", () => {
    for (const raw of ["9876543210", "09876543210", "+91 98765 43210", "919876543210", "0091 9876543210"]) expect(storePhone(raw, true), raw).toBe("919876543210");
    // 10 digits that happen to start with 91
    expect(storePhone("9123456789", true)).toBe("919123456789");
    for (const raw of ["91", "987654321", "91987654321", "1234567890", "abc"]) expect(storePhone(raw, true), raw).toBeNull();
    expect(storePhone("+971 50 123 4567", true)).toBe("971501234567");
    expect(storePhone("+1 415 555 2671", false)).toBe("14155552671");
  });

  it("saves the store's number with its country code", async () => {
    expect((await db.store.findUniqueOrThrow({ where: { slug } })).whatsappNumber).toBe("919876543210");
    const bad = await call(saveStore(request("PUT", { name: "Shop", slug, whatsappNumber: "12345" }), undefined));
    expect(bad.status).toBe(400);
  });
});

describe("products", () => {
  it("can't use another store's category", async () => {
    expect((await call(addProduct(request("POST", { name: "X", price: 5, categoryId: otherCategory }), undefined))).status).toBe(400);
    const p = await product({});
    expect((await call(editProduct(request("PATCH", { id: p.id, categoryId: otherCategory }), undefined))).status).toBe(400);
  });

  it("changes only the fields that are sent", async () => {
    const p = await product({ compareAtPrice: 1500, variants: ["S", "M"], images: ["/demo/a.jpg"], description: "Nice" });
    const { json } = await call(editProduct(request("PATCH", { id: p.id, price: 900 }), undefined));
    expect(json.product).toMatchObject({ price: 900, compareAtPrice: 1500, variants: ["S", "M"], images: ["/demo/a.jpg"], description: "Nice", isAvailable: true });
    // A price above the MRP is no discount
    expect((await call(editProduct(request("PATCH", { id: p.id, price: 1600 }), undefined))).json.product.compareAtPrice).toBeNull();
  });

  it("keeps categories with Hindi names apart", async () => {
    const a = await call(addCategory(request("POST", { name: "जूते" }), undefined));
    const b = await call(addCategory(request("POST", { name: "कपड़े" }), undefined));
    expect(a.json.category.id).not.toBe(b.json.category.id);
    expect((await call(deleteCategory(request("DELETE", undefined, `?id=${a.json.category.id}`), undefined))).status).toBe(200);
  });
});

describe("checkout", () => {
  it("takes prices from the database and numbers orders per store", async () => {
    const p = await product({ price: 1299, variants: ["UK 8", "UK 9"] });
    const before = (await db.store.findUniqueOrThrow({ where: { slug } })).lastOrderNumber;
    const { status, json } = await order({ items: [{ productId: p.id, quantity: 2, variant: "UK 9" }] });
    expect(status).toBe(201);
    expect(json).toMatchObject({ totalAmount: 2598, orderNumber: before + 1 });
    expect(json.whatsappUrl).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/);
    expect(decodeURIComponent(json.whatsappUrl)).toContain("Shoe (UK 9) × 2 = ₹2,598");
  });

  it("gives parallel orders different numbers", async () => {
    const p = await product({});
    const all = await Promise.all(Array.from({ length: 6 }, () => order({ items: [{ productId: p.id, quantity: 1 }] })));
    expect(all.map((o) => o.status)).toEqual(Array(6).fill(201));
    expect(new Set(all.map((o) => o.json.orderNumber)).size).toBe(6);
  });

  it("orders nothing when something in the cart has changed, and says what", async () => {
    const sized = await product({ variants: ["UK 8"] });
    const gone = await product({ isAvailable: false });
    const dearer = await product({ price: 1200 });
    const count = () => db.storeOrder.count({ where: { store: { slug } } });
    const before = await count();
    const { status, json } = await order({
      items: [
        { productId: sized.id, quantity: 1, variant: "UK 99 FREE" },
        { productId: sized.id, quantity: 1 },
        { productId: gone.id, quantity: 1 },
        { productId: dearer.id, quantity: 1, price: 1000 },
      ],
    });
    expect(status).toBe(409);
    expect(json.issues).toEqual([
      { productId: sized.id, variant: "UK 99 FREE", reason: "variant" },
      { productId: sized.id, variant: null, reason: "variant" },
      { productId: gone.id, variant: null, reason: "unavailable" },
      { productId: dearer.id, variant: null, reason: "price", price: 1200 },
    ]);
    expect(await count()).toBe(before);
  });

  it("keeps items in past orders after the product is deleted", async () => {
    const p = await product({ name: "Old shoe", price: 700 });
    const { json } = await order({ items: [{ productId: p.id, quantity: 1 }] });
    expect((await call(deleteProduct(request("DELETE", undefined, `?id=${p.id}`), undefined))).status).toBe(200);
    const saved = await db.storeOrder.findUniqueOrThrow({ where: { id: json.orderId }, include: { items: true } });
    expect(saved.items).toMatchObject([{ productId: null, productName: "Old shoe", price: 700, quantity: 1 }]);
  });

  it("is closed while the shop is closed or the workspace is suspended", async () => {
    const items = [{ productId: (await product({})).id, quantity: 1 }];
    await db.store.update({ where: { slug }, data: { isActive: false } });
    expect((await order({ items })).json.code).toBe("closed");
    expect((await getPublicStore(slug))?.open).toBe(false);
    await db.store.update({ where: { slug }, data: { isActive: true } });
    await db.organization.update({ where: { id: org.id }, data: { suspendedAt: new Date() } });
    expect((await order({ items })).status).toBe(403);
    expect((await getPublicStore(slug))?.open).toBe(false);
  });

  it("adds new buyers to the CRM but never renames or opts in an existing contact by itself", async () => {
    const items = [{ productId: (await product({})).id, quantity: 1 }];
    const find = (phone: string) => db.contact.findUniqueOrThrow({ where: { orgId_phone: { orgId: org.id, phone } } });
    await order({ customerName: "Rahul", customerPhone: "9811112222", items });
    expect(await find("919811112222")).toMatchObject({ name: "Rahul", source: "store", optedInAt: null });
    await order({ customerName: "HACKED", customerPhone: "09811112222", items });
    expect(await find("919811112222")).toMatchObject({ name: "Rahul", optedInAt: null });
    await order({ customerPhone: "9811112222", marketingConsent: true, items });
    expect(await find("919811112222")).toMatchObject({ optInSource: "store", optedInAt: expect.any(Date) });
    // STOP wins over a tick at checkout
    await db.contact.create({ data: { orgId: org.id, phone: "919811113333", name: "Asha", optedOut: true } });
    await order({ customerPhone: "9811113333", marketingConsent: true, items });
    expect(await find("919811113333")).toMatchObject({ optedOut: true, optedInAt: null });
  });

  it("limits orders per phone number and per address", async () => {
    const items = [{ productId: (await product({})).id, quantity: 1 }];
    const samePhone = [];
    for (let i = 0; i < 6; i++) samePhone.push((await order({ customerPhone: "9822223333", items })).status);
    expect(samePhone).toEqual([201, 201, 201, 201, 201, 429]);
    const sameAddress = [];
    for (let i = 0; i < 16; i++) sameAddress.push((await order({ customerPhone: `98330000${String(i).padStart(2, "0")}`, items }, "10.9.9.9")).status);
    expect(sameAddress.filter((s) => s === 201)).toHaveLength(15);
    expect(sameAddress.at(-1)).toBe(429);
  });
});

describe("stock", () => {
  it("goes down with an order, refuses what is not there, and comes back on cancel", async () => {
    const p = await product({ name: "Atta", price: 60, stock: 3 });
    const first = await order({ items: [{ productId: p.id, quantity: 2 }] });
    expect(first.status).toBe(201);
    expect((await db.storeProduct.findUniqueOrThrow({ where: { id: p.id } })).stock).toBe(1);
    const short = await order({ items: [{ productId: p.id, quantity: 2 }] });
    expect(short.status).toBe(409);
    expect(short.json.issues).toEqual([{ productId: p.id, variant: null, reason: "stock", available: 1 }]);
    const last = await order({ items: [{ productId: p.id, quantity: 1 }] });
    expect(last.status).toBe(201);
    expect((await db.storeProduct.findUniqueOrThrow({ where: { id: p.id } })).stock).toBe(0);
    // Counted-out products leave the public shelf
    expect((await getPublicStore(slug))?.products.some((x) => x.id === p.id)).toBe(false);
    // "Can't do this order" puts it back
    const moved = await call(moveOrder(request("PATCH", { id: first.json.orderId, status: "CANCELLED" }), undefined));
    expect(moved.status).toBe(200);
    expect((await db.storeProduct.findUniqueOrThrow({ where: { id: p.id } })).stock).toBe(2);
  });

  it("never touches a product the shop doesn't count", async () => {
    const p = await product({ name: "Socks", price: 99 });
    expect((await db.storeProduct.findUniqueOrThrow({ where: { id: p.id } })).stock).toBeNull();
    expect((await order({ items: [{ productId: p.id, quantity: 9 }] })).status).toBe(201);
    expect((await db.storeProduct.findUniqueOrThrow({ where: { id: p.id } })).stock).toBeNull();
  });

  it("adds many products in one call, the way the kirana list does", async () => {
    const res = await call(
      addProduct(
        request("POST", { items: [{ name: "Sugar 1 kg", price: 48 }, { name: "Cheeni 1 kg", price: 48, stock: 12 }] }),
        undefined,
      ),
    );
    expect(res.status).toBe(201);
    expect(res.json.products).toHaveLength(2);
    const made = await db.storeProduct.findMany({ where: { store: { slug }, name: { in: ["Sugar 1 kg", "Cheeni 1 kg"] } } });
    expect(made).toHaveLength(2);
    expect(made.find((x) => x.name === "Cheeni 1 kg")?.stock).toBe(12);
    expect(made.find((x) => x.name === "Sugar 1 kg")?.stock).toBeNull();
  });
});

describe("UPI payment", () => {
  const claim = (body: object, shop = slug) => {
    const req = new NextRequest("http://localhost/api", { method: "POST", headers: { "x-forwarded-for": `10.1.0.${++ip}` }, body: JSON.stringify(body) });
    return call(claimPayment(req, { params: Promise.resolve({ slug: shop }) }));
  };
  const save = (data: object) => call(saveStore(request("PUT", { name: "Shop", slug, whatsappNumber: "98765 43210", ...data }), undefined));
  const newOrder = async (extra: object = {}) => (await order({ items: [{ productId: (await product({ price: 499 })).id, quantity: 1 }], ...extra })).json as { orderId: string; whatsappUrl: string };
  const paymentOf = async (id: string) => (({ payment, paymentRef }) => ({ payment, paymentRef }))(await db.storeOrder.findUniqueOrThrow({ where: { id } }));

  it("is off without a UPI ID, and refuses an e-mail address or a phone number as one", async () => {
    const { orderId } = await newOrder();
    expect((await claim({ orderId })).status).toBe(404);
    for (const upiId of ["shop@gmail.com", "9876543210", "@ybl", "a b@"]) expect((await save({ upiId })).status, upiId).toBe(400);
    expect((await save({ upiId: " Shop.1@OkAxis " })).status).toBe(200);
    expect((await db.store.findUniqueOrThrow({ where: { slug } })).upiId).toBe("shop.1@okaxis");
    // Saved again without the field, as an older client would: unchanged
    await save({});
    const shop = await getPublicStore(slug);
    expect(shop).toMatchObject({ takesUpi: true });
    expect(JSON.stringify(shop)).not.toContain("okaxis");
  });

  it("only the shop can call an order paid", async () => {
    const { orderId } = await newOrder();
    expect((await claim({ orderId, ref: "12" })).status).toBe(400);
    expect((await claim({ orderId, payment: "PAID", ref: "4321 8765 0912" })).status).toBe(200);
    expect(await paymentOf(orderId)).toEqual({ payment: "CLAIMED", paymentRef: "432187650912" });

    expect((await call(moveOrder(request("PATCH", { id: orderId, payment: "PAID" }), undefined))).json.order).toMatchObject({ payment: "PAID", status: "SENT_TO_WHATSAPP" });
    // The buyer pressing again changes nothing
    expect((await claim({ orderId, ref: "999999999999" })).status).toBe(200);
    expect(await paymentOf(orderId)).toEqual({ payment: "PAID", paymentRef: "432187650912" });
  });

  it("isn't possible for a cancelled order or through another shop", async () => {
    const { orderId } = await newOrder();
    expect((await claim({ orderId }, `other-${stamp}`)).status).toBe(404);
    await db.storeOrder.update({ where: { id: orderId }, data: { status: "CANCELLED" } });
    expect((await claim({ orderId })).status).toBe(409);
    expect((await paymentOf(orderId)).payment).toBe("UNPAID");
  });

  it("writes to customers in the shop's language", async () => {
    await save({ language: "hi" });
    const { whatsappUrl } = await newOrder();
    expect(decodeURIComponent(whatsappUrl)).toMatch(/ऑर्डर/);
    const { id } = await product({});
    expect((await order({ customerPhone: "9812", items: [{ productId: id, quantity: 1 }], language: "hi" })).json.error).toMatch(/[\u0900-\u097f]/);
    await save({ language: "en" });
  });

  it("stops when the shop leaves rupees", async () => {
    expect((await save({ currency: "AED" })).status).toBe(200);
    expect((await db.store.findUniqueOrThrow({ where: { slug } })).upiId).toBeNull();
    await save({ currency: "INR" });
  });
});

describe("messages to a buyer", () => {
  const o = (data: object) => ({ id: "o1", orderNumber: 7, totalAmount: 1250, customerName: "Asha Verma", status: "CONFIRMED", payment: "UNPAID", ...data }) as Order;
  const shop = { name: "Sharma Shoes", slug: "sharma", currency: "INR", language: "en", upiId: "s@ybl" };

  it("carry the way to pay only while money is due", () => {
    const link = "https://x.test/store/sharma/pay/o1";
    expect(orderMessage(o({}), shop, "https://x.test")).toContain(link);
    expect(orderMessage(o({}), { ...shop, language: "hi" }, "https://x.test")).toMatch(/^नमस्ते Asha जी!.*₹1,250/);
    for (const data of [{ payment: "CLAIMED" }, { payment: "PAID" }, { status: "COMPLETED" }, { status: "CANCELLED" }]) expect(orderMessage(o(data), shop, "https://x.test")).not.toContain(link);
    expect(orderMessage(o({}), { ...shop, upiId: null }, "https://x.test")).not.toContain("/pay/");
  });
});

describe("a customer's orders", () => {
  it("belong to their phone number, in this shop only, without the cancelled ones", async () => {
    const phone = "919811122233";
    const { id: storeId } = await db.store.findUniqueOrThrow({ where: { orgId: org.id } });
    const { id: otherStoreId } = await db.store.findUniqueOrThrow({ where: { orgId: other.id } });
    const add = (n: number, status: "SENT_TO_WHATSAPP" | "COMPLETED" | "CANCELLED", store = storeId) => db.storeOrder.create({ data: { storeId: store, orderNumber: 9000 + n, status, totalAmount: n * 100, customerPhone: phone } });
    await add(1, "SENT_TO_WHATSAPP");
    await add(2, "COMPLETED");
    await add(4, "CANCELLED");
    await add(8, "COMPLETED", otherStoreId);

    expect((await orderTotals(org.id, [phone, "911111111111"])).totals).toEqual(new Map([[phone, { count: 2, spent: 300, waiting: 1 }]]));
    const shop = await customerShop(org.id, phone);
    expect([shop!.orderCount, shop!.spent, shop!.orders.length]).toEqual([2, 300, 3]);

    // The contact list filters, which bulk actions use too
    const tdb = orgDb(org.id);
    await db.contact.createMany({ data: [phone, "919811122244"].map((p) => ({ orgId: org.id, phone: p })) });
    const found = async (orders: "any" | "new") => (await tdb.contact.findMany({ where: await contactWhere(tdb, { orders }), select: { phone: true } })).map((c) => c.phone);
    expect(await found("new")).toContain(phone);
    await db.storeOrder.updateMany({ where: { customerPhone: phone, status: "SENT_TO_WHATSAPP" }, data: { status: "COMPLETED" } });
    expect(await found("new")).not.toContain(phone);
    expect(await found("any")).toContain(phone);
    expect(await found("any")).not.toContain("919811122244");
    // A workspace without a shop has no buyers
    const bare = await db.organization.create({ data: { name: "Bare", slug: `bare-${stamp}` } });
    expect([bare.currency, bare.timezone]).toEqual(["INR", "Asia/Kolkata"]);
    expect(await contactWhere(orgDb(bare.id), { orders: "any" })).toEqual({ AND: [{ phone: { in: [] } }] });
    expect(await customerShop(bare.id, phone)).toBeNull();
    await db.organization.delete({ where: { id: bare.id } });
  });
});

describe("photos", () => {
  const send = (data: Buffer) => {
    const form = new FormData();
    form.append("file", new File([new Uint8Array(data)], "a.jpg", { type: "image/jpeg" }));
    return call(upload(new NextRequest("http://localhost/api", { method: "POST", body: form }), undefined));
  };

  it("accepts real images only and deletes them with the product", async () => {
    expect((await send(Buffer.from("<svg onload=alert(1)>"))).status).toBe(400);
    const { status, json } = await send(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]));
    expect(status).toBe(201);
    const file = json.url.split("/").pop();
    expect(json.url).toBe(`/api/public/store-media/${org.id}/${file}`);
    expect(await readStoreImage(org.id, file)).toHaveLength(7);
    const p = await product({ images: [json.url] });
    await deleteProduct(request("DELETE", undefined, `?id=${p.id}`), undefined);
    expect(await readStoreImage(org.id, file)).toBeNull();
  });

  it("can't read anything outside the store folder", async () => {
    expect(await readStoreImage(org.id, "../2026/12/abc.jpg")).toBeNull();
    expect(await readStoreImage("..", `${"a".repeat(32)}.jpg`)).toBeNull();
    expect(imageTypeOf(Buffer.from("RIFF0000WEBPVP8 "))).toBe("webp");
  });
});
