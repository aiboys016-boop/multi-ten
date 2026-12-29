import { describe, expect, it } from "vitest";
import { findProductBySegment, productHref, toProductSlug, whatsappOgImage } from "@/lib/store/format";

describe("product slug URLs and WhatsApp JPEG OG helper", () => {
  const sample = [
    { id: "prd_a82c30073138076c", name: "Sea Buckthorn Juice" },
    { id: "prd_fa99586b64db32b4", name: "Sea Buckthorn Berry & Leaf Tea — 50g" },
    { id: "prd_dup1", name: "Churpi — 100g" },
    { id: "prd_dup2", name: "Churpi — 100g" },
    { id: "prd_hi1", name: "पहाड़ी हल्दी" },
  ];

  it("builds clean ASCII slugs and falls back to ID for non-Latin names", () => {
    expect(toProductSlug("Sea Buckthorn Juice")).toBe("sea-buckthorn-juice");
    expect(toProductSlug("Sea Buckthorn Berry & Leaf Tea — 50g")).toBe("sea-buckthorn-berry-and-leaf-tea-50g");
    expect(productHref("panchachuli-organic", sample[0]!, sample)).toBe("/store/panchachuli-organic/item/sea-buckthorn-juice");
    expect(productHref("panchachuli-organic", sample[4]!, sample)).toBe("/store/panchachuli-organic/item/prd_hi1");
  });

  it("disambiguates duplicate names in the same store using --id suffix", () => {
    expect(productHref("panchachuli-organic", sample[2]!, sample)).toBe("/store/panchachuli-organic/item/churpi-100g--prd_dup1");
    expect(productHref("panchachuli-organic", sample[3]!, sample)).toBe("/store/panchachuli-organic/item/churpi-100g--prd_dup2");
  });

  it("resolves clean slugs, --id suffixes, and legacy raw IDs", () => {
    expect(findProductBySegment(sample, "sea-buckthorn-juice")?.id).toBe("prd_a82c30073138076c");
    expect(findProductBySegment(sample, "prd_a82c30073138076c")?.id).toBe("prd_a82c30073138076c");
    expect(findProductBySegment(sample, "churpi-100g--prd_dup2")?.id).toBe("prd_dup2");
    expect(findProductBySegment(sample, "missing-item")).toBeUndefined();
  });

  it("forces Cloudinary og:image URLs to JPEG while preserving non-Cloudinary URLs", () => {
    const cldOpt = "https://res.cloudinary.com/grufnjm0/image/upload/f_auto,q_auto,w_900/v1798474415/digidukaan/x.jpg";
    const cldRaw = "https://res.cloudinary.com/grufnjm0/image/upload/v1798474415/digidukaan/x.jpg";
    expect(whatsappOgImage(cldOpt)).toBe(
      "https://res.cloudinary.com/grufnjm0/image/upload/f_jpg,q_auto:good,w_1200,h_1200,c_limit/v1798474415/digidukaan/x.jpg",
    );
    expect(whatsappOgImage(cldRaw)).toBe(
      "https://res.cloudinary.com/grufnjm0/image/upload/f_jpg,q_auto:good,w_1200,h_1200,c_limit/v1798474415/digidukaan/x.jpg",
    );
    expect(whatsappOgImage("/demo/kolhapuri.jpg")).toBe("/demo/kolhapuri.jpg");
    expect(whatsappOgImage(null)).toBeUndefined();
  });
});
