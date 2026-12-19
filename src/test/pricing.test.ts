import { describe, expect, it } from "vitest";

import { filterProducts } from "@/lib/catalog";
import { discountPercent, formatPrice, tierFor, tierPrice } from "@/lib/pricing";
import type { Product } from "@/lib/shopify";

function product(over: Partial<Product>): Product {
  return {
    id: "1",
    handle: "p",
    title: "Product",
    description: "",
    descriptionHtml: "",
    vendor: "Velora Goods",
    category: "Hubs",
    tags: [],
    available: true,
    images: [],
    options: [],
    variants: [],
    price: 499000,
    compareAt: null,
    ...over,
  };
}

const handles = (list: Product[]) => list.map((p) => p.handle);

describe("tiered pricing", () => {
  it("puts quantities in the 1–4, 5–19 and 20+ bands", () => {
    expect(tierFor(1).id).toBe("1-4");
    expect(tierFor(4).id).toBe("1-4");
    expect(tierFor(5).id).toBe("5-19");
    expect(tierFor(19).id).toBe("5-19");
    expect(tierFor(20).id).toBe("20+");
  });

  it("takes 8% off at 5–19 pcs and 15% off at 20+ pcs", () => {
    expect(tierPrice(500000, "1-4")).toBe(500000);
    expect(tierPrice(500000, "5-19")).toBe(460000);
    expect(tierPrice(500000, "20+")).toBe(425000);
  });
});

describe("price display", () => {
  it("shows so'm with grouped thousands and converts to dollars", () => {
    expect(formatPrice(499000, "UZS")).toBe("499 000 so'm");
    expect(formatPrice(1280000, "USD")).toBe("$100.00");
  });

  it("works out the saving against a crossed-out price", () => {
    expect(discountPercent(499000, 599000)).toBe(17);
    expect(discountPercent(499000, null)).toBe(0);
  });
});

describe("catalog filters", () => {
  const hub = product({ handle: "hub", price: 499000, tags: ["bestseller"] });
  const cable = product({ handle: "cable", category: "Cables", price: 89000 });
  const dock = product({ handle: "dock", price: 1890000, available: false });
  const all = [dock, cable, hub];

  it("keeps only products under $50 for the Under $50 pill", () => {
    expect(handles(filterProducts(all, { tag: "under50" }))).toEqual(["hub", "cable"]);
  });

  it("filters by category and by stock", () => {
    expect(handles(filterProducts(all, { cat: "Cables" }))).toEqual(["cable"]);
    expect(handles(filterProducts(all, { stock: true }))).not.toContain("dock");
  });

  it("applies the price ceiling to the selected quantity band", () => {
    // 499 000 so'm is $38.98 at list price and $33.13 at 20+ pcs.
    expect(handles(filterProducts(all, { max: 35 }))).toEqual(["cable"]);
    expect(handles(filterProducts(all, { max: 35, tier: "20+" }))).toEqual(["hub", "cable"]);
  });

  it("sorts by price from low to high", () => {
    expect(handles(filterProducts(all, { sort: "price" }))).toEqual(["cable", "hub", "dock"]);
  });
});
