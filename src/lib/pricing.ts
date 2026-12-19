export type Currency = "USD" | "UZS";

/** Display rate only; all prices are stored in USD. */
export const UZS_PER_USD = 12800;

export type Tier = { min: number; max: number | null; price: number };
export type TierId = "1-4" | "5-19" | "20+";

export const TIER_BANDS: { id: TierId; label: string; min: number }[] = [
  { id: "1-4", label: "1–4 pcs", min: 1 },
  { id: "5-19", label: "5–19 pcs", min: 5 },
  { id: "20+", label: "20+ pcs", min: 20 },
];

export function formatPrice(usd: number, currency: Currency): string {
  if (currency === "UZS") {
    const sum = Math.round((usd * UZS_PER_USD) / 100) * 100;
    return `${sum.toLocaleString("en-US").replace(/,/g, " ")} so'm`;
  }
  return `$${usd.toFixed(2)}`;
}

/** Unit price for a quantity: the highest tier whose minimum the quantity reaches. */
export function unitPrice(tiers: Tier[], qty: number): number {
  let price = tiers[0]?.price ?? 0;
  for (const tier of tiers) {
    if (qty >= tier.min) price = tier.price;
  }
  return price;
}

/** Price a product offers in a quantity band, or undefined when it has no such tier. */
export function bandPrice(tiers: Tier[], band: TierId): number | undefined {
  if (band === "1-4") return tiers[0]?.price;
  const min = band === "5-19" ? 5 : 20;
  return tiers.find((t) => t.min === min)?.price;
}

export function tierLabel(tier: Tier): string {
  return tier.max === null ? `${tier.min}+ pcs` : `${tier.min}–${tier.max} pcs`;
}

type Promo =
  | { type: "percent"; value: number; label: string }
  | { type: "fixed"; value: number; minSubtotal: number; label: string };

export const PROMOS: Record<string, Promo> = {
  VELORA10: { type: "percent", value: 10, label: "10% off your order" },
  REELS5: { type: "fixed", value: 5, minSubtotal: 40, label: "$5 off orders over $40" },
};

export function findPromo(code: string): Promo | undefined {
  return PROMOS[code.trim().toUpperCase()];
}

const cents = (n: number) => Math.round(n * 100) / 100;

export function promoDiscount(code: string | null, subtotal: number): number {
  const promo = code ? findPromo(code) : undefined;
  if (!promo) return 0;
  if (promo.type === "percent") return cents((subtotal * promo.value) / 100);
  return subtotal >= promo.minSubtotal ? Math.min(promo.value, subtotal) : 0;
}

export type ShippingId = "standard" | "express" | "pickup";

export const SHIPPING: {
  id: ShippingId;
  label: string;
  eta: string;
  price: number;
  freeOver?: number;
}[] = [
  { id: "standard", label: "Standard delivery", eta: "5–8 days", price: 4.9, freeOver: 75 },
  { id: "express", label: "Express courier", eta: "2–3 days", price: 12.9 },
  { id: "pickup", label: "Pickup point", eta: "Ready in 3–5 days", price: 0 },
];

export function shippingCost(id: ShippingId, subtotal: number): number {
  const method = SHIPPING.find((m) => m.id === id);
  if (!method || subtotal === 0) return 0;
  if (method.freeOver !== undefined && subtotal >= method.freeOver) return 0;
  return method.price;
}

export type Totals = { subtotal: number; discount: number; shipping: number; total: number };

export function cartTotals(
  lines: { unit: number; qty: number }[],
  promo: string | null,
  shippingId: ShippingId,
): Totals {
  const subtotal = cents(lines.reduce((sum, l) => sum + l.unit * l.qty, 0));
  const discount = promoDiscount(promo, subtotal);
  const shipping = shippingCost(shippingId, subtotal - discount);
  return { subtotal, discount, shipping, total: cents(subtotal - discount + shipping) };
}
