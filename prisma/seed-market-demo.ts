/**
 * Seeds 4 realistic demo shops (Clothing, Kirana, Electronics, Jeweler) with UPI IDs,
 * verified Unsplash photography, stock counts, variants, and sample order counts,
 * plus 2 local-photo products on Sharma Shoes so every marketplace filter & section shines.
 *
 * Safe & idempotent: re-running skips existing orgs/stores/products by slug/name.
 * Run: npx tsx prisma/seed-market-demo.ts
 */
import "dotenv/config";
import { db } from "@/lib/db";
import { DEMO_STORE_PHONE } from "@/lib/store/schema";

interface SeedProduct {
  name: string;
  category: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  images: string[];
  variants: string[];
  stock: number | null;
}

interface SeedShop {
  orgSlug: string;
  orgName: string;
  storeSlug: string;
  name: string;
  description: string;
  coverUrl: string;
  boardColor: string;
  language: string;
  upiId: string;
  ordersToEnsure: number;
  products: SeedProduct[];
}

const SHOPS: SeedShop[] = [
  {
    orgSlug: "demo-kala-vastra",
    orgName: "Kala Vastra (Demo)",
    storeSlug: "kala-vastra",
    name: "Kala Vastra",
    description: "Handloom kurtas, crisp everyday shirts, raw denim & cozy hoodies crafted for modern Indian wardrobes.",
    coverUrl: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1000&q=80",
    boardColor: "rani",
    language: "en",
    upiId: "kalavastra@ybl",
    ordersToEnsure: 7,
    products: [
      {
        name: "Handloom Silk Kurta Set",
        category: "Ethnic Wear",
        description: "Breathable cotton-silk festive kurta tailored for clean drape. Ideal for weddings, pujas, and evening gatherings.",
        price: 1899,
        compareAtPrice: 2799,
        images: [
          "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80",
          "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&q=80",
        ],
        variants: ["S", "M", "L", "XL"],
        stock: 4,
      },
      {
        name: "Oxford Cotton Casual Shirt",
        category: "Casual Wear",
        description: "100% combed cotton button-down shirt with soft wash finish. Crisp collar built for office to weekend wear.",
        price: 899,
        compareAtPrice: 1299,
        images: ["https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&q=80"],
        variants: ["M", "L", "XL"],
        stock: 18,
      },
      {
        name: "Slim Tapered Indigo Denim",
        category: "Casual Wear",
        description: "Mid-rise stretch indigo jeans with reinforced pockets and vintage enzyme wash.",
        price: 1499,
        compareAtPrice: 2199,
        images: ["https://images.unsplash.com/photo-1542272604-787c3835535d?w=800&q=80"],
        variants: ["30", "32", "34", "36"],
        stock: 9,
      },
      {
        name: "Heavyweight Fleece Hoodie",
        category: "Casual Wear",
        description: "320 GSM brushed cotton fleece pullover with double-lined hood and kangaroo pocket.",
        price: 1199,
        compareAtPrice: 1699,
        images: ["https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800&q=80"],
        variants: ["S", "M", "L", "XL"],
        stock: 3,
      },
    ],
  },
  {
    orgSlug: "demo-gupta-kirana",
    orgName: "Gupta Kirana Mart (Demo)",
    storeSlug: "gupta-kirana",
    name: "Gupta Kirana Mart",
    description: "ताज़ा राशन, मसाले, तेल और रोज़मर्रा का सामान — 45 मिनट में लोकल होम डिलीवरी और सीधा UPI भुगतान।",
    coverUrl: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=1000&q=80",
    boardColor: "hara",
    language: "hi",
    upiId: "guptakirana@okaxis",
    ordersToEnsure: 14,
    products: [
      {
        name: "Royal Aged Basmati Rice 5kg",
        category: "Staples",
        description: "Extra-long grain 2-year aged aromatic basmati rice ideal for biryani and everyday pulao.",
        price: 449,
        compareAtPrice: 540,
        images: ["https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800&q=80"],
        variants: ["1 kg", "5 kg", "10 kg"],
        stock: 25,
      },
      {
        name: "Whole Spice Masala Combo",
        category: "Staples",
        description: "Freshly packed haldi, mirch, dhaniya, jeera & garam masala sourced straight from wholesale farms.",
        price: 299,
        compareAtPrice: 399,
        images: ["https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=800&q=80"],
        variants: ["250g", "500g"],
        stock: 14,
      },
      {
        name: "Cold-Pressed Mustard Oil 1L",
        category: "Oils & Tea",
        description: "Pure kachi ghani sarson oil with strong natural aroma. Zero mineral oil or preservatives.",
        price: 210,
        compareAtPrice: 255,
        images: ["https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=800&q=80"],
        variants: ["500 ml", "1 L", "2 L"],
        stock: 4,
      },
      {
        name: "Assam Gold CTC Tea 500g",
        category: "Oils & Tea",
        description: "Rich brisk Assam garden blend for strong morning masala chai with golden colour.",
        price: 265,
        compareAtPrice: 320,
        images: ["https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=800&q=80"],
        variants: ["250g", "500g", "1 kg"],
        stock: 30,
      },
    ],
  },
  {
    orgSlug: "demo-bytezone",
    orgName: "ByteZone Electronics (Demo)",
    storeSlug: "bytezone-electronics",
    name: "ByteZone Electronics",
    description: "Original audio gear, smartwatches & everyday tech accessories with local warranty support and fast WhatsApp help.",
    coverUrl: "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=1000&q=80",
    boardColor: "kajal",
    language: "en",
    upiId: "bytezone@paytm",
    ordersToEnsure: 5,
    products: [
      {
        name: "Studio Wireless Headphones",
        category: "Audio",
        description: "Active noise cancellation, 40-hour battery life, plush memory-foam earcups, and USB-C fast charge.",
        price: 2499,
        compareAtPrice: 4299,
        images: ["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80"],
        variants: ["Matte Black", "Silver"],
        stock: 5,
      },
      {
        name: "Minimal Chronos Smart Watch",
        category: "Wearables",
        description: "AMOLED display, Bluetooth calling, heart-rate & SpO2 tracking, IP68 splash resistance.",
        price: 3299,
        compareAtPrice: 5499,
        images: ["https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80"],
        variants: ["42mm", "46mm"],
        stock: 7,
      },
      {
        name: "BassBox Portable BT Speaker",
        category: "Audio",
        description: "Compact 16W dual-driver Bluetooth speaker with deep bass radiator and 12-hour playtime.",
        price: 1399,
        compareAtPrice: 1999,
        images: ["https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800&q=80"],
        variants: ["Charcoal", "Sand"],
        stock: 12,
      },
      {
        name: "AirPod-Style TWS Earbuds",
        category: "Audio",
        description: "Low-latency gaming mode, dual-mic ENC calls, snug silicone tips, and compact pocket case.",
        price: 1149,
        compareAtPrice: 2499,
        images: ["https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&q=80"],
        variants: ["White", "Obsidian"],
        stock: 2,
      },
    ],
  },
  {
    orgSlug: "demo-sona-mahal",
    orgName: "Sona Mahal Jewellers (Demo)",
    storeSlug: "sona-mahal",
    name: "Sona Mahal Jewellers",
    description: "Hallmark-inspired festive designs, daily wear chains, zircon rings & bridal kundan sets. Custom orders welcome on WhatsApp.",
    coverUrl: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=1000&q=80",
    boardColor: "haldi",
    language: "en",
    upiId: "sonamahal@okicici",
    ordersToEnsure: 4,
    products: [
      {
        name: "22K Gold-Plated Pendant Chain",
        category: "Necklaces & Rings",
        description: "Anti-tarnish micro-gold finish pendant chain crafted for weddings, gifting, and everyday elegance.",
        price: 4899,
        compareAtPrice: 6500,
        images: ["https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=800&q=80"],
        variants: ["16 inch", "18 inch", "20 inch"],
        stock: 3,
      },
      {
        name: "Solitaire Zircon Promise Ring",
        category: "Necklaces & Rings",
        description: "AAA-grade cubic zirconia solitaire set on rhodium-finished band with velvet gift box.",
        price: 2199,
        compareAtPrice: 2999,
        images: ["https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=800&q=80"],
        variants: ["Size 6", "Size 7", "Size 8"],
        stock: 8,
      },
      {
        name: "Handcrafted Kundan Bangle Pair",
        category: "Bangles & Earrings",
        description: "Traditional Rajasthani kundan setting with smooth comfort-fit inner rim for long festive wear.",
        price: 3499,
        compareAtPrice: 4499,
        images: ["https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=800&q=80"],
        variants: ["2.4", "2.6", "2.8"],
        stock: 4,
      },
      {
        name: "Antique Pearl Drop Earrings",
        category: "Bangles & Earrings",
        description: "Lightweight temple-inspired drops paired with lustrous freshwater-look pearls.",
        price: 1299,
        compareAtPrice: 1899,
        images: ["https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=800&q=80"],
        variants: ["Gold Finish"],
        stock: 11,
      },
    ],
  },
];

const slugify = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function main() {
  const owner = await db.user.findUnique({ where: { email: "admin@demo.test" } });
  if (!owner) throw new Error("admin@demo.test not found — run demo seed first.");
  const freePlan = await db.plan.findFirst({ where: { priceMonthly: 0 }, orderBy: { sortOrder: "asc" } });

  for (const shop of SHOPS) {
    const org = await db.organization.upsert({
      where: { slug: shop.orgSlug },
      update: {},
      create: {
        name: shop.orgName,
        slug: shop.orgSlug,
        timezone: "Asia/Kolkata",
        locale: shop.language,
        currency: "INR",
      },
    });

    await db.membership.upsert({
      where: { orgId_userId: { orgId: org.id, userId: owner.id } },
      update: {},
      create: { orgId: org.id, userId: owner.id, role: "OWNER" },
    });

    if (freePlan) {
      await db.subscription.upsert({
        where: { orgId: org.id },
        update: { status: "ACTIVE" },
        create: { orgId: org.id, planId: freePlan.id, interval: "MONTHLY", status: "ACTIVE", currentPeriodStart: new Date(), currentPeriodEnd: null },
      });
    }

    const store = await db.store.upsert({
      where: { slug: shop.storeSlug },
      update: {
        description: shop.description,
        coverUrl: shop.coverUrl,
        boardColor: shop.boardColor,
        language: shop.language,
        upiId: shop.upiId,
        upiBusiness: true,
        isActive: true,
      },
      create: {
        orgId: org.id,
        name: shop.name,
        slug: shop.storeSlug,
        description: shop.description,
        coverUrl: shop.coverUrl,
        boardColor: shop.boardColor,
        language: shop.language,
        currency: "INR",
        whatsappNumber: DEMO_STORE_PHONE,
        upiId: shop.upiId,
        upiBusiness: true,
        isActive: true,
      },
    });

    const catIds = new Map<string, string>();
    for (const p of shop.products) {
      if (!catIds.has(p.category)) {
        const cat = await db.storeCategory.upsert({
          where: { storeId_slug: { storeId: store.id, slug: slugify(p.category) } },
          update: {},
          create: { storeId: store.id, name: p.category, slug: slugify(p.category) },
        });
        catIds.set(p.category, cat.id);
      }
      const existing = await db.storeProduct.findFirst({ where: { storeId: store.id, name: p.name } });
      if (!existing) {
        await db.storeProduct.create({
          data: {
            storeId: store.id,
            categoryId: catIds.get(p.category)!,
            name: p.name,
            description: p.description,
            price: p.price,
            compareAtPrice: p.compareAtPrice,
            images: p.images,
            variants: p.variants,
            stock: p.stock,
            isAvailable: true,
          },
        });
      }
    }

    const existingOrders = await db.storeOrder.count({ where: { storeId: store.id } });
    if (existingOrders < shop.ordersToEnsure) {
      const firstProduct = await db.storeProduct.findFirst({ where: { storeId: store.id }, orderBy: { createdAt: "asc" } });
      if (firstProduct) {
        for (let n = existingOrders + 1; n <= shop.ordersToEnsure; n++) {
          await db.storeOrder.create({
            data: {
              storeId: store.id,
              orderNumber: n,
              totalAmount: firstProduct.price,
              status: "COMPLETED",
              payment: "PAID",
              customerName: `Demo Buyer ${n}`,
              customerPhone: DEMO_STORE_PHONE,
              items: {
                create: {
                  productId: firstProduct.id,
                  productName: firstProduct.name,
                  variant: firstProduct.variants[0] ?? null,
                  quantity: 1,
                  price: firstProduct.price,
                },
              },
            },
          });
        }
        await db.store.update({ where: { id: store.id }, data: { lastOrderNumber: shop.ordersToEnsure } });
      }
    }
    console.log(`Seeded ${shop.name} (/store/${shop.storeSlug}) — UPI: ${shop.upiId}`);
  }

  // Enrich Sharma Shoes with 2 local-photo products (keeps upiId null so UPI Ready filter shows real filtering)
  const sharma = await db.store.findUnique({ where: { slug: "sharma-shoes" } });
  if (sharma) {
    if (!sharma.description) {
      await db.store.update({
        where: { id: sharma.id },
        data: { description: "Everyday sneakers, formal leather loafers & handcrafted Kolhapuris straight from our local showroom." },
      });
    }
    const casualCat = await db.storeCategory.upsert({
      where: { storeId_slug: { storeId: sharma.id, slug: "loafers-sandals" } },
      update: {},
      create: { storeId: sharma.id, name: "Loafers & Sandals", slug: "loafers-sandals" },
    });
    const extras: Omit<SeedProduct, "category">[] = [
      {
        name: "Tan Leather Penny Loafer",
        description: "Hand-finished supple leather slip-on with cushioned insole for office and smart-casual evenings.",
        price: 1799,
        compareAtPrice: 2499,
        images: ["/demo/brown-loafer.jpg"],
        variants: ["UK 7", "UK 8", "UK 9", "UK 10"],
        stock: 3,
      },
      {
        name: "Hand-Stitched Kolhapuri Sandal",
        description: "Classic braided leather Kolhapuri crafted for breathable comfort with kurtas and denim.",
        price: 799,
        compareAtPrice: 1199,
        images: ["/demo/kolhapuri.jpg"],
        variants: ["UK 6", "UK 7", "UK 8", "UK 9"],
        stock: 10,
      },
    ];
    for (const p of extras) {
      const exists = await db.storeProduct.findFirst({ where: { storeId: sharma.id, name: p.name } });
      if (!exists) {
        await db.storeProduct.create({
          data: { storeId: sharma.id, categoryId: casualCat.id, ...p, isAvailable: true },
        });
      }
    }
    console.log("Enriched Sharma Shoes with 2 local-photo products.");
  }

  const [storeCount, prodCount, catCount, orderCount] = await Promise.all([
    db.store.count({ where: { isActive: true } }),
    db.storeProduct.count({ where: { isAvailable: true } }),
    db.storeCategory.count(),
    db.storeOrder.count(),
  ]);
  console.log(`Totals => ${storeCount} active stores | ${prodCount} products | ${catCount} categories | ${orderCount} orders`);
  await db.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await db.$disconnect();
  process.exit(1);
});
