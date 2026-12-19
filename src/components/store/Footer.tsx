import { Link } from "@tanstack/react-router";

import { CATEGORIES } from "@/lib/catalog";
import { useUiStore } from "@/stores/uiStore";

import { DM_HANDLE, DM_URL } from "./ProductDetail";

const linkClass = "text-sm text-muted-foreground hover:text-foreground";

export function Footer() {
  const openCart = useUiStore((s) => s.openCart);

  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <p className="font-display text-sm font-semibold tracking-[0.22em]">
            VELORA <span className="text-muted-foreground">GOODS</span>
          </p>
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            Desk setup gear from verified suppliers, single pieces to wholesale.
          </p>
        </div>

        <nav aria-label="Shop">
          <p className="label-caps mb-3 text-muted-foreground">Shop</p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-1">
            {CATEGORIES.map((category) => (
              <li key={category}>
                <Link to="/" search={{ cat: category }} hash="catalog" className={linkClass}>
                  {category}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Marketplace">
          <p className="label-caps mb-3 text-muted-foreground">Marketplace</p>
          <ul className="space-y-2">
            <li>
              <Link to="/" search={{ tag: "deals" }} hash="catalog" className={linkClass}>
                Deals
              </Link>
            </li>
            <li>
              <Link to="/" search={{ tag: "bulk" }} hash="catalog" className={linkClass}>
                Bulk / Wholesale
              </Link>
            </li>
            <li>
              <Link to="/" search={{ tag: "reels" }} hash="catalog" className={linkClass}>
                Reels Picks
              </Link>
            </li>
            <li>
              <Link to="/suppliers" className={linkClass}>
                Suppliers
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <p className="label-caps mb-3 text-muted-foreground">Orders &amp; help</p>
          <ul className="space-y-2">
            <li>
              <button type="button" onClick={() => openCart("cart")} className={`${linkClass} cursor-pointer`}>
                Cart
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => openCart("status")}
                className={`${linkClass} cursor-pointer`}
              >
                Order status
              </button>
            </li>
            <li>
              <a href={DM_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
                Order via DM
              </a>
            </li>
            <li>
              <a
                href={`https://www.instagram.com/${DM_HANDLE}/`}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                Instagram @{DM_HANDLE}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-muted-foreground">
          © 2026 Velora Goods. Prices in so'm; USD shown as an approximate conversion.
        </p>
      </div>
    </footer>
  );
}
