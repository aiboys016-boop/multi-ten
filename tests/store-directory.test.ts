import { describe, expect, it } from "vitest";
import { canAttachToParent, categoryDepth, descendantCategoryIds, sortCategoriesByTree } from "@/lib/store/categories";
import { computeCouponDiscount, normalizeCouponCode } from "@/lib/store/coupon";
import { isOrgLockedForDirectory } from "@/lib/store/directory";
import { driveFileId, resolveDriveImage } from "@/lib/store/drive";
import { isSafeImageUrl, storeSettingsSchema } from "@/lib/store/schema";

const DAY = 86_400_000;
const now = new Date("2026-12-26T00:00:00Z");

describe("isOrgLockedForDirectory", () => {
  it("locks suspended orgs even when billing is disabled", () => {
    expect(
      isOrgLockedForDirectory(
        { suspendedAt: now, subscription: null },
        { enabled: false, signupPlanId: null, graceDays: 3 },
        now,
      ),
    ).toBe(true);
  });

  it("allows active orgs when billing is disabled", () => {
    expect(
      isOrgLockedForDirectory(
        { suspendedAt: null, subscription: null },
        { enabled: false, signupPlanId: null, graceDays: 3 },
        now,
      ),
    ).toBe(false);
  });

  it("locks missing subscription only when no signup plan exists", () => {
    expect(
      isOrgLockedForDirectory(
        { suspendedAt: null, subscription: null },
        { enabled: true, signupPlanId: null, graceDays: 3 },
        now,
      ),
    ).toBe(true);
    expect(
      isOrgLockedForDirectory(
        { suspendedAt: null, subscription: null },
        { enabled: true, signupPlanId: "free-plan", graceDays: 3 },
        now,
      ),
    ).toBe(false);
  });

  it("locks expired paid subscriptions past grace window and keeps active/past-due inside grace", () => {
    const billing = { enabled: true, signupPlanId: "free-plan", graceDays: 3 };
    expect(
      isOrgLockedForDirectory(
        { suspendedAt: null, subscription: { status: "ACTIVE", currentPeriodEnd: new Date(now.getTime() - 5 * DAY) } },
        billing,
        now,
      ),
    ).toBe(true);
    expect(
      isOrgLockedForDirectory(
        { suspendedAt: null, subscription: { status: "ACTIVE", currentPeriodEnd: new Date(now.getTime() - 1 * DAY) } },
        billing,
        now,
      ),
    ).toBe(false);
  });
});

describe("storeSettingsSchema businessType", () => {
  const base = {
    name: "Kala Boutique",
    slug: "kala-boutique",
    whatsappNumber: "9876543210",
    currency: "INR",
  };

  it("accepts SHOP, BOUTIQUE, or omitted and rejects unknown values", () => {
    expect(storeSettingsSchema.safeParse({ ...base, businessType: "SHOP" }).success).toBe(true);
    expect(storeSettingsSchema.safeParse({ ...base, businessType: "BOUTIQUE" }).success).toBe(true);
    expect(storeSettingsSchema.safeParse(base).success).toBe(true);
    expect(storeSettingsSchema.safeParse({ ...base, businessType: "HOTEL" }).success).toBe(false);
  });

  it("allows https Google Maps / Instagram links and blocks javascript: URLs and spoofed domains", () => {
    expect(storeSettingsSchema.safeParse({ ...base, mapsUrl: "https://maps.app.goo.gl/abc", instagramUrl: "https://instagram.com/kala" }).success).toBe(true);
    expect(storeSettingsSchema.safeParse({ ...base, mapsUrl: "https://www.google.com/maps/place/Test" }).success).toBe(true);
    expect(storeSettingsSchema.safeParse({ ...base, mapsUrl: "", instagramUrl: null }).success).toBe(true);
    expect(storeSettingsSchema.safeParse({ ...base, mapsUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(storeSettingsSchema.safeParse({ ...base, mapsUrl: "https://evil.example/maps" }).success).toBe(false);
    expect(storeSettingsSchema.safeParse({ ...base, mapsUrl: "https://maps.google.evil.com/" }).success).toBe(false);
    expect(storeSettingsSchema.safeParse({ ...base, mapsUrl: "https://www.google.evil.com/maps" }).success).toBe(false);
    expect(storeSettingsSchema.safeParse({ ...base, mapsUrl: "https://user:pass@maps.app.goo.gl/abc" }).success).toBe(false);
    expect(storeSettingsSchema.safeParse({ ...base, mapsUrl: "https://www.google.co.in/maps/place/Test" }).success).toBe(true);
    expect(storeSettingsSchema.safeParse({ ...base, instagramUrl: "https://evil.example/ig" }).success).toBe(false);
    expect(storeSettingsSchema.safeParse({ ...base, instagramUrl: "http://insecure.example/ig" }).success).toBe(false);
  });

  it("allows only https or single-slash relative image URLs", () => {
    expect(isSafeImageUrl("https://cdn.example.com/a.webp")).toBe(true);
    expect(isSafeImageUrl("/demo/black-runner.jpg")).toBe(true);
    expect(isSafeImageUrl("/api/img?id=1234567890&w=800")).toBe(true);
    expect(isSafeImageUrl("//evil.example/x.png")).toBe(false);
    expect(isSafeImageUrl("/\\evil.example/x.png")).toBe(false);
    expect(isSafeImageUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeImageUrl("data:image/svg+xml,<svg onload=alert(1)>")).toBe(false);
    expect(isSafeImageUrl("http://insecure.example/x.jpg")).toBe(false);
    expect(storeSettingsSchema.safeParse({ ...base, logoUrl: "javascript:alert(1)" }).success).toBe(false);
  });
});

describe("Google Drive image proxy helpers", () => {
  it("rewrites valid Drive share URLs and leaves non-Drive URLs untouched", () => {
    expect(driveFileId("https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrSt/view?usp=sharing")).toBe("1AbCdEfGhIjKlMnOpQrSt");
    expect(resolveDriveImage("https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrSt/view", 800)).toBe(
      "/api/img?id=1AbCdEfGhIjKlMnOpQrSt&w=800",
    );
    expect(driveFileId("https://evil.example.com/file/d/1AbCdEfGhIjKlMnOpQrSt/view")).toBeNull();
    expect(resolveDriveImage("https://cdn.example.com/photo.jpg", 800)).toBe("https://cdn.example.com/photo.jpg");
  });
});

describe("per-shop buyer coupon math", () => {
  it("normalizes codes and clamps percent/flat discounts safely", () => {
    expect(normalizeCouponCode("  diwali 10! ")).toBe("DIWALI10");
    expect(computeCouponDiscount(1000, { type: "PERCENT", value: 10, minOrder: 0 })).toBe(100);
    expect(computeCouponDiscount(500, { type: "PERCENT", value: 10, minOrder: 600 })).toBe(0);
    expect(computeCouponDiscount(100, { type: "FLAT", value: 500, minOrder: 0 })).toBe(99);
  });
});

describe("3-level store category hierarchy", () => {
  const tree = [
    { id: "c1", name: "Clothes", parentId: null },
    { id: "c2", name: "Winter Wear", parentId: "c1" },
    { id: "c3", name: "Hoodie", parentId: "c2" },
    { id: "c4", name: "Shoes", parentId: null },
  ];
  const byId = new Map(tree.map((c) => [c.id, c]));

  it("computes depth, tree ordering, and breadcrumb labels", () => {
    expect(categoryDepth("c1", byId)).toBe(0);
    expect(categoryDepth("c2", byId)).toBe(1);
    expect(categoryDepth("c3", byId)).toBe(2);
    expect(sortCategoriesByTree(tree).map((c) => c.pathLabel)).toEqual([
      "Clothes",
      "Clothes › Winter Wear",
      "Clothes › Winter Wear › Hoodie",
      "Shoes",
    ]);
  });

  it("collects all descendants and enforces max 3 levels (blocks 4th level)", () => {
    expect([...descendantCategoryIds("c1", tree)].sort()).toEqual(["c1", "c2", "c3"]);
    expect([...descendantCategoryIds("c2", tree)].sort()).toEqual(["c2", "c3"]);
    expect(canAttachToParent("c1", byId)).toEqual({ ok: true });
    expect(canAttachToParent("c2", byId)).toEqual({ ok: true });
    expect(canAttachToParent("c3", byId)).toEqual({ ok: false, reason: "max_depth" });
    expect(canAttachToParent("missing", byId)).toEqual({ ok: false, reason: "not_found" });
  });
});
