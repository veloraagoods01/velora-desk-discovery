import { isTierId, tierPrice, toUsd, type TierId } from "./pricing";
import type { CatalogSearch } from "./search";
import type { Product } from "./shopify";

export const CATEGORIES = [
  "Gaming Gear",
  "Hubs",
  "Cooling",
  "Keyboards",
  "Cables",
  "Audio",
  "Desk Mats",
  "Lighting",
  "Accessories",
] as const;

export const PILLS = [
  { id: "bestseller", label: "Bestsellers" },
  { id: "reels", label: "Reels Picks" },
  { id: "bulk", label: "Bulk / Wholesale" },
  { id: "new", label: "New Arrivals" },
  { id: "under50", label: "Under $50" },
] as const;

export const SHIP_SPEEDS = [
  { id: "24h", label: "Ships in 24 hours" },
  { id: "3d", label: "Ships in 3 days" },
] as const;

export const SORTS = [
  { id: "popular", label: "Most Popular" },
  { id: "price", label: "Price Low-High" },
  { id: "fast", label: "Fast Dispatch" },
] as const;

export function activeTier(search: CatalogSearch): TierId {
  return isTierId(search.tier) ? search.tier : "1-4";
}

export function shipSpeed(product: Product): "24h" | "3d" | null {
  if (product.tags.includes("ship-24h")) return "24h";
  if (product.tags.includes("ship-3d")) return "3d";
  return null;
}

const dispatchRank = (p: Product) => (shipSpeed(p) === "24h" ? 0 : 1);
const popularRank = (p: Product) => (p.tags.includes("bestseller") ? 0 : 1);

function matchesTag(product: Product, tag: string): boolean {
  if (tag === "under50") return toUsd(product.price) < 50;
  if (tag === "deals") return product.compareAt !== null && product.compareAt > product.price;
  return product.tags.includes(tag);
}

/** Products that pass every active filter, in the chosen order. */
export function filterProducts(products: Product[], search: CatalogSearch): Product[] {
  const tier = activeTier(search);
  const q = search.q?.trim().toLowerCase();
  const { cat, tag, sup, max, ship } = search;

  const kept = products.filter((p) => {
    if (cat && p.category !== cat) return false;
    if (sup && p.vendor !== sup) return false;
    if (tag && !matchesTag(p, tag)) return false;
    if (search.stock && !p.available) return false;
    if (ship && shipSpeed(p) !== ship) return false;
    if (max !== undefined && toUsd(tierPrice(p.price, tier)) > max) return false;
    if (q) {
      const haystack = `${p.title} ${p.vendor} ${p.category} ${p.description}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  if (search.sort === "price") return kept.toSorted((a, b) => a.price - b.price);
  if (search.sort === "fast") return kept.toSorted((a, b) => dispatchRank(a) - dispatchRank(b));
  return kept.toSorted((a, b) => popularRank(a) - popularRank(b));
}
