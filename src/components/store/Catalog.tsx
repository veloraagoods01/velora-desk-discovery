import { LayoutGrid, List, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { activeTier, filterProducts, PILLS, shipSpeed, SORTS } from "@/lib/catalog";
import { formatPrice, tierPrice } from "@/lib/pricing";
import type { CatalogPatch, CatalogSearch } from "@/lib/search";
import type { Product } from "@/lib/shopify";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/uiStore";

import { Filters } from "./Filters";
import { ProductCard } from "./ProductCard";

const MAX_COMPARE = 3;

type Props = {
  products: Product[];
  search: CatalogSearch;
  setSearch: (patch: CatalogPatch) => void;
  onQuickView: (handle: string) => void;
};

export function Catalog({ products, search, setSearch, onQuickView }: Props) {
  const currency = useUiStore((s) => s.currency);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [compare, setCompare] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const tier = activeTier(search);
  const view = search.view === "list" ? "list" : "grid";
  const visible = filterProducts(products, search);
  const compared = products.filter((p) => compare.includes(p.handle));

  const toggleCompare = (handle: string) =>
    setCompare((current) =>
      current.includes(handle)
        ? current.filter((h) => h !== handle)
        : [...current, handle].slice(-MAX_COMPARE),
    );

  const chips: { label: string; clear: CatalogPatch }[] = [];
  if (search.q) chips.push({ label: `“${search.q}”`, clear: { q: undefined } });
  if (search.cat) chips.push({ label: search.cat, clear: { cat: undefined } });
  if (search.sup) chips.push({ label: search.sup, clear: { sup: undefined } });
  if (search.tag) {
    const pill = PILLS.find((p) => p.id === search.tag);
    chips.push({ label: pill?.label ?? "Deals", clear: { tag: undefined } });
  }

  return (
    <section id="catalog" className="mx-auto max-w-7xl scroll-mt-36 px-4 py-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label-caps text-muted-foreground">Catalog</p>
          <h2 className="mt-1 text-2xl font-semibold">Desk setup gear</h2>
        </div>
        <p className="font-mono text-xs text-muted-foreground" aria-live="polite">
          {visible.length} of {products.length} products
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-20 rounded-lg border border-border bg-card px-4">
            <Filters search={search} setSearch={setSearch} idPrefix="desk" />
            <div className="h-4" />
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="lg:hidden"
              onClick={() => setFiltersOpen(true)}
            >
              <SlidersHorizontal />
              Filters
            </Button>
            <Select
              value={SORTS.some((s) => s.id === search.sort) ? (search.sort ?? "popular") : "popular"}
              onValueChange={(value) => setSearch({ sort: value === "popular" ? undefined : value })}
            >
              <SelectTrigger aria-label="Sort products" className="h-8 w-44 bg-card text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORTS.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.label}
                  </SelectItem>
                ))}
                <SelectItem value="rated" disabled>
                  Best Rated (no reviews yet)
                </SelectItem>
              </SelectContent>
            </Select>

            <div className="ml-auto flex rounded-md border border-border bg-card p-0.5">
              {(
                [
                  { id: "grid", label: "Grid view", Icon: LayoutGrid },
                  { id: "list", label: "Compact list view", Icon: List },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-label={label}
                  aria-pressed={view === id}
                  onClick={() => setSearch({ view: id === "grid" ? undefined : id })}
                  className={cn(
                    "grid size-7 cursor-pointer place-items-center rounded",
                    view === id ? "bg-accent text-foreground" : "text-muted-foreground",
                  )}
                >
                  <Icon className="size-4" />
                </button>
              ))}
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {chips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setSearch(chip.clear)}
                  aria-label={`Remove filter ${chip.label}`}
                  className="flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs hover:border-ring"
                >
                  {chip.label}
                  <X className="size-3 text-muted-foreground" />
                </button>
              ))}
            </div>
          )}

          {visible.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border px-6 py-16 text-center">
              <p className="font-display text-lg font-semibold">No products found</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {products.length === 0
                  ? "The store has no products yet."
                  : "Try a different search or remove a filter."}
              </p>
            </div>
          ) : (
            <div
              className={
                view === "list"
                  ? "grid gap-3"
                  : "grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4"
              }
            >
              {visible.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  view={view}
                  tier={tier}
                  compared={compare.includes(product.handle)}
                  onToggleCompare={toggleCompare}
                  onQuickView={onQuickView}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="left" className="w-[88%] overflow-y-auto bg-card sm:max-w-sm">
          <SheetHeader className="text-left">
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>{visible.length} products match</SheetDescription>
          </SheetHeader>
          <Filters search={search} setSearch={setSearch} idPrefix="sheet" />
          <Button className="mt-4 w-full" onClick={() => setFiltersOpen(false)}>
            Show {visible.length} products
          </Button>
        </SheetContent>
      </Sheet>

      {compared.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
          <div className="flex items-center gap-3 rounded-full border border-border bg-card py-1.5 pl-4 pr-1.5 shadow-panel">
            <span className="text-sm">
              {compared.length} of {MAX_COMPARE} to compare
            </span>
            <Button size="sm" variant="ghost" onClick={() => setCompare([])}>
              Clear
            </Button>
            <Button size="sm" className="rounded-full" onClick={() => setCompareOpen(true)}>
              Compare
            </Button>
          </div>
        </div>
      )}

      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto bg-card">
          <DialogHeader>
            <DialogTitle>Compare products</DialogTitle>
            <DialogDescription>Side by side, up to {MAX_COMPARE} items.</DialogDescription>
          </DialogHeader>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead>
                <tr>
                  <th className="w-28" />
                  {compared.map((p) => (
                    <th key={p.id} className="p-2 align-top font-medium">
                      {p.images[0] && (
                        <img
                          src={p.images[0].url}
                          alt={p.images[0].alt}
                          className="mb-2 aspect-square w-24 rounded-md object-cover"
                        />
                      )}
                      {p.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="[&_td]:border-t [&_td]:border-border [&_td]:p-2 [&_td]:align-top">
                {(
                  [
                    ["Price", (p: Product) => formatPrice(p.price, currency)],
                    ["At 20+ pcs", (p: Product) => formatPrice(tierPrice(p.price, "20+"), currency)],
                    ["Supplier", (p: Product) => p.vendor],
                    ["Category", (p: Product) => p.category],
                    [
                      "Dispatch",
                      (p: Product) =>
                        shipSpeed(p) === "24h" ? "24 hours" : shipSpeed(p) === "3d" ? "3 days" : "—",
                    ],
                    ["Stock", (p: Product) => (p.available ? "In stock" : "Out of stock")],
                    [
                      "Options",
                      (p: Product) =>
                        p.options.map((o) => `${o.name}: ${o.values.join(", ")}`).join(" · ") || "—",
                    ],
                  ] as const
                ).map(([label, read]) => (
                  <tr key={label}>
                    <td className="label-caps text-muted-foreground">{label}</td>
                    {compared.map((p) => (
                      <td key={p.id}>{read(p)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
