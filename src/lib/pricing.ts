export type Currency = "USD" | "UZS";

/** The store charges in UZS; USD is an approximate display conversion. */
export const UZS_PER_USD = 12800;

export type TierId = "1-4" | "5-19" | "20+";
export type Tier = { id: TierId; label: string; min: number; max: number | null; off: number };

/** Wholesale ladder: percent off the list price per piece. */
export const TIERS: Tier[] = [
  { id: "1-4", label: "1–4 pcs", min: 1, max: 4, off: 0 },
  { id: "5-19", label: "5–19 pcs", min: 5, max: 19, off: 8 },
  { id: "20+", label: "20+ pcs", min: 20, max: null, off: 15 },
];

export function isTierId(value: string | undefined): value is TierId {
  return TIERS.some((t) => t.id === value);
}

export function toUsd(uzs: number): number {
  return uzs / UZS_PER_USD;
}

export function formatPrice(uzs: number, currency: Currency): string {
  if (currency === "USD") return `$${toUsd(uzs).toFixed(2)}`;
  const grouped = Math.round(uzs)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${grouped} so'm`;
}

/** The tier a quantity falls into: the highest tier whose minimum it reaches. */
export function tierFor(qty: number): Tier {
  let match = TIERS[0];
  for (const tier of TIERS) {
    if (qty >= tier.min) match = tier;
  }
  if (!match) throw new Error("No pricing tiers configured");
  return match;
}

/** Unit price in UZS for a tier, rounded to the nearest 100 so'm. */
export function tierPrice(listPrice: number, tierId: TierId): number {
  const tier = TIERS.find((t) => t.id === tierId);
  const off = tier?.off ?? 0;
  return Math.round((listPrice * (100 - off)) / 100 / 100) * 100;
}

/** Whole-percent saving against a crossed-out price, 0 when there is none. */
export function discountPercent(price: number, compareAt: number | null): number {
  if (compareAt === null || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}
