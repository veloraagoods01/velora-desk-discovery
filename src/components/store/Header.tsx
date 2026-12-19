import { Link, useLocation, useNavigate, useSearch } from "@tanstack/react-router";
import { PackageSearch, Search, ShoppingBag } from "lucide-react";
import { useState, type FormEvent } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORIES } from "@/lib/catalog";
import { mergeSearch, parseCatalogSearch, type CatalogPatch } from "@/lib/search";
import { useCartStore } from "@/stores/cartStore";
import { useUiStore } from "@/stores/uiStore";

export function Header() {
  const navigate = useNavigate();
  const onHome = useLocation({ select: (l) => l.pathname === "/" });
  const search = parseCatalogSearch(useSearch({ strict: false }));
  const q = search.q ?? "";
  const [text, setText] = useState(q);
  const [seenQ, setSeenQ] = useState(q);
  if (q !== seenQ) {
    setSeenQ(q);
    if (q !== text.trim()) setText(q);
  }

  const currency = useUiStore((s) => s.currency);
  const setCurrency = useUiStore((s) => s.setCurrency);
  const openCart = useUiStore((s) => s.openCart);
  const count = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));

  const go = (patch: CatalogPatch, replace: boolean) =>
    void navigate({
      to: "/",
      search: mergeSearch(onHome ? search : {}, patch),
      replace,
      resetScroll: false,
      ...(onHome ? {} : { hash: "catalog" }),
    });

  const onType = (value: string) => {
    setText(value);
    if (onHome) go({ q: value.trim() || undefined }, true);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    go({ q: text.trim() || undefined }, onHome);
    if (onHome) document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
  };

  const searchBar = (
    <form
      onSubmit={onSubmit}
      role="search"
      className="flex h-10 w-full items-center rounded-md border border-border bg-card focus-within:border-ring"
    >
      <Select
        value={search.cat ?? "all"}
        onValueChange={(value) => go({ cat: value === "all" ? undefined : value }, onHome)}
      >
        <SelectTrigger
          aria-label="Search category"
          className="h-full w-auto max-w-32 shrink-0 gap-1 rounded-none border-0 border-r border-border bg-transparent px-3 text-xs text-muted-foreground shadow-none focus:ring-0"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          {CATEGORIES.map((c) => (
            <SelectItem key={c} value={c}>
              {c}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <input
        type="search"
        value={text}
        onChange={(e) => onType(e.target.value)}
        placeholder="Search hubs, keyboards, cables…"
        aria-label="Search products"
        className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-hidden placeholder:text-muted-foreground"
      />
      <button
        type="submit"
        aria-label="Search"
        className="grid h-full w-10 shrink-0 cursor-pointer place-items-center text-muted-foreground hover:text-foreground"
      >
        <Search className="size-4" />
      </button>
    </form>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:h-16 sm:gap-5">
        <Link to="/" className="shrink-0 font-display text-sm font-semibold tracking-[0.22em]">
          VELORA <span className="text-muted-foreground">GOODS</span>
        </Link>

        <div className="hidden min-w-0 flex-1 md:block">{searchBar}</div>

        <nav className="ml-auto flex items-center gap-1 text-sm md:ml-0">
          <Link
            to="/"
            search={{ tag: "deals" }}
            hash="catalog"
            className="hidden rounded-md px-2.5 py-2 text-muted-foreground hover:text-foreground sm:block"
          >
            Deals
          </Link>
          <Link
            to="/suppliers"
            className="hidden rounded-md px-2.5 py-2 text-muted-foreground hover:text-foreground sm:block"
          >
            Suppliers
          </Link>
          <Select
            value={currency}
            onValueChange={(value) => setCurrency(value === "USD" ? "USD" : "UZS")}
          >
            <SelectTrigger
              aria-label="Currency"
              className="h-9 w-auto gap-1 border-border bg-transparent px-2.5 font-mono text-xs shadow-none"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="UZS">UZS</SelectItem>
              <SelectItem value="USD">USD</SelectItem>
            </SelectContent>
          </Select>
          <button
            type="button"
            onClick={() => openCart("status")}
            aria-label="Orders"
            className="grid size-9 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <PackageSearch className="size-4.5" />
          </button>
          <button
            type="button"
            onClick={() => openCart("cart")}
            aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
            className="relative grid size-9 cursor-pointer place-items-center rounded-md border border-border hover:bg-accent"
          >
            <ShoppingBag className="size-4.5" />
            {count > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-signal px-1 font-mono text-[10px] font-semibold text-signal-foreground">
                {count}
              </span>
            )}
          </button>
        </nav>
      </div>
      <div className="px-4 pb-3 md:hidden">{searchBar}</div>
    </header>
  );
}
