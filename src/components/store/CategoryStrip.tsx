import { Link } from "@tanstack/react-router";
import {
  Cable,
  Fan,
  Gamepad2,
  Headphones,
  Keyboard,
  LayoutGrid,
  Lightbulb,
  Menu,
  Package,
  RectangleHorizontal,
  Usb,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CATEGORIES, PILLS } from "@/lib/catalog";
import type { CatalogPatch, CatalogSearch } from "@/lib/search";
import type { Product } from "@/lib/shopify";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  "Gaming Gear": Gamepad2,
  Hubs: Usb,
  Cooling: Fan,
  Keyboards: Keyboard,
  Cables: Cable,
  Audio: Headphones,
  "Desk Mats": RectangleHorizontal,
  Lighting: Lightbulb,
  Accessories: Package,
};

type Props = {
  search: CatalogSearch;
  setSearch: (patch: CatalogPatch) => void;
  products: Product[];
};

export function CategoryStrip({ search, setSearch, products }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const suppliers = [...new Set(products.map((p) => p.vendor))];
  const countIn = (category: string) => products.filter((p) => p.category === category).length;

  const tab = (label: string, value: string | undefined, Icon: LucideIcon) => {
    const active = search.cat === value;
    return (
      <button
        key={label}
        type="button"
        aria-pressed={active}
        onClick={() => setSearch({ cat: value })}
        className={cn(
          "flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 py-3 text-sm transition-colors",
          active
            ? "border-foreground text-foreground"
            : "border-transparent text-muted-foreground hover:text-foreground",
        )}
      >
        <Icon className="size-4" />
        {label}
      </button>
    );
  };

  return (
    <div className="border-b border-border">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex items-center">
          <Popover open={menuOpen} onOpenChange={setMenuOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="mr-2 flex shrink-0 cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm hover:bg-accent"
              >
                <Menu className="size-4" />
                <span className="hidden sm:inline">All categories</span>
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[min(92vw,36rem)] p-0">
              <div className="grid gap-px bg-border sm:grid-cols-[1.4fr_1fr]">
                <div className="bg-card p-4">
                  <p className="label-caps mb-3 text-muted-foreground">Shop by category</p>
                  <ul className="grid grid-cols-2 gap-1">
                    {CATEGORIES.map((category) => {
                      const Icon = ICONS[category] ?? Package;
                      return (
                        <li key={category}>
                          <button
                            type="button"
                            onClick={() => {
                              setSearch({ cat: category });
                              setMenuOpen(false);
                            }}
                            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-accent"
                          >
                            <Icon className="size-4 text-muted-foreground" />
                            <span className="min-w-0 flex-1 truncate">{category}</span>
                            <span className="font-mono text-xs text-muted-foreground">
                              {countIn(category)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <div className="bg-card p-4">
                  <p className="label-caps mb-3 text-muted-foreground">Suppliers</p>
                  <ul className="space-y-1">
                    {suppliers.map((supplier) => (
                      <li key={supplier}>
                        <button
                          type="button"
                          onClick={() => {
                            setSearch({ sup: supplier });
                            setMenuOpen(false);
                          }}
                          className="w-full cursor-pointer rounded-md px-2 py-2 text-left text-sm hover:bg-accent"
                        >
                          {supplier}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex gap-3 border-t border-border pt-3 text-sm">
                    <Link to="/suppliers" className="text-muted-foreground hover:text-foreground">
                      All suppliers
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setSearch({ tag: "deals" });
                        setMenuOpen(false);
                      }}
                      className="cursor-pointer text-muted-foreground hover:text-foreground"
                    >
                      Deals
                    </button>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <div className="no-scrollbar flex min-w-0 flex-1 overflow-x-auto">
            {tab("All", undefined, LayoutGrid)}
            {CATEGORIES.map((category) => tab(category, category, ICONS[category] ?? Package))}
          </div>
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto py-3">
          {PILLS.map((pill) => {
            const active = search.tag === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSearch({ tag: active ? undefined : pill.id })}
                className={cn(
                  "shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
