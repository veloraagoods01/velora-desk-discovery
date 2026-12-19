/** Catalog state kept in the URL of the home page. Every field is optional. */
export type CatalogSearch = {
  q?: string;
  cat?: string;
  tag?: string;
  sup?: string;
  sort?: string;
  view?: string;
  max?: number;
  rating?: number;
  stock?: boolean;
  ship?: string;
  tier?: string;
};

export type CatalogPatch = { [K in keyof CatalogSearch]?: CatalogSearch[K] | undefined };

const STRING_KEYS = ["q", "cat", "tag", "sup", "sort", "view", "ship", "tier"] as const;

export function parseCatalogSearch(raw: Record<string, unknown>): CatalogSearch {
  const out: CatalogSearch = {};
  for (const key of STRING_KEYS) {
    const value = raw[key];
    if (typeof value === "string" && value !== "") out[key] = value;
    else if (typeof value === "number") out[key] = String(value);
  }
  const max = raw["max"];
  if (typeof max === "number" && Number.isFinite(max) && max > 0) out.max = max;
  const rating = raw["rating"];
  if (typeof rating === "number" && Number.isFinite(rating) && rating > 0) out.rating = rating;
  if (raw["stock"] === true) out.stock = true;
  return out;
}

export function mergeSearch(prev: CatalogSearch, patch: CatalogPatch): CatalogSearch {
  return parseCatalogSearch({ ...prev, ...patch });
}
