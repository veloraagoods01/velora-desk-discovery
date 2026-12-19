import { Link } from "@tanstack/react-router";
import { BadgeCheck, Eye, GitCompareArrows, ShoppingBag, Star, Truck } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { shipSpeed } from "@/lib/catalog";
import { discountPercent, formatPrice, tierPrice, TIERS, type TierId } from "@/lib/pricing";
import type { Product } from "@/lib/shopify";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/uiStore";

import { defaultVariant, useAddToCart } from "./useAddToCart";

type Props = {
  product: Product;
  view: "grid" | "list";
  tier: TierId;
  compared: boolean;
  onToggleCompare: (handle: string) => void;
  onQuickView: (handle: string) => void;
};

function badges(product: Product): { label: string; strong: boolean }[] {
  const list: { label: string; strong: boolean }[] = [];
  const off = discountPercent(product.price, product.compareAt);
  if (off > 0) list.push({ label: `−${off}%`, strong: true });
  if (product.tags.includes("reels")) list.push({ label: "Reels pick", strong: false });
  if (product.tags.includes("new")) list.push({ label: "New", strong: false });
  else if (product.tags.includes("bestseller")) list.push({ label: "Bestseller", strong: false });
  return list.slice(0, 2);
}

export function EmptyStars({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-0.5 text-border", className)} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} className="size-3" />
      ))}
    </span>
  );
}

export function ProductCard({ product, view, tier, compared, onToggleCompare, onQuickView }: Props) {
  const currency = useUiStore((s) => s.currency);
  const { add, isLoading } = useAddToCart();
  const [imageIndex, setImageIndex] = useState(0);
  const image = product.images[imageIndex] ?? product.images[0];
  const list = view === "list";
  const speed = shipSpeed(product);
  const band = TIERS.find((t) => t.id === tier);
  const bulkPrice = tierPrice(product.price, "20+");

  return (
    <article
      className={cn(
        "flex overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-ring",
        list ? "flex-row" : "flex-col",
      )}
    >
      <div className={cn("relative shrink-0 bg-background", list ? "w-28 sm:w-44" : "aspect-square")}>
        <Link to="/product/$handle" params={{ handle: product.handle }} className="block size-full">
          {image && (
            <img
              src={image.url}
              alt={image.alt}
              loading="lazy"
              width={600}
              height={600}
              className="size-full object-cover"
            />
          )}
        </Link>
        <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1">
          {badges(product).map((badge) => (
            <span
              key={badge.label}
              className={cn(
                "rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
                badge.strong
                  ? "bg-signal text-signal-foreground"
                  : "border border-border bg-background/80 text-foreground backdrop-blur-sm",
              )}
            >
              {badge.label}
            </span>
          ))}
        </div>
        {product.images.length > 1 && (
          <div className="absolute inset-x-0 bottom-1 flex justify-center">
            {product.images.map((img, i) => (
              <button
                key={img.url}
                type="button"
                aria-label={`Show photo ${i + 1} of ${product.images.length}`}
                aria-pressed={i === imageIndex}
                onClick={() => setImageIndex(i)}
                className="grid size-5 cursor-pointer place-items-center"
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full transition-colors",
                    i === imageIndex ? "bg-foreground" : "bg-foreground/30",
                  )}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={cn("flex min-w-0 flex-1 gap-3 p-3", list ? "flex-col sm:flex-row" : "flex-col")}>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <BadgeCheck className="size-3.5 shrink-0 text-signal" />
            <span className="truncate">{product.vendor}</span>
            <span className="shrink-0">· Verified supplier</span>
          </p>
          <h3 className="font-sans text-sm font-medium leading-snug tracking-normal">
            <Link
              to="/product/$handle"
              params={{ handle: product.handle }}
              className="line-clamp-2 hover:underline"
            >
              {product.title}
            </Link>
          </h3>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <EmptyStars />
            No reviews yet
          </p>
          <div className="mt-auto pt-1">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-base font-semibold">
                {formatPrice(tierPrice(product.price, tier), currency)}
              </span>
              {tier === "1-4" && product.compareAt !== null && product.compareAt > product.price && (
                <span className="text-xs text-muted-foreground line-through">
                  {formatPrice(product.compareAt, currency)}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {tier === "1-4"
                ? `MOQ 1 pc · ${formatPrice(bulkPrice, currency)} at 20+`
                : `per pc at ${band?.label ?? ""} · quote via DM`}
            </p>
            {!product.available ? (
              <p className="mt-1 text-xs text-destructive">Out of stock</p>
            ) : (
              speed && (
                <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <Truck className="size-3.5" />
                  {speed === "24h" ? "Ships in 24 hours" : "Ships in 3 days"}
                </p>
              )
            )}
          </div>
        </div>

        <div className={cn("flex gap-2", list ? "flex-row sm:w-40 sm:flex-col sm:justify-center" : "flex-col")}>
          <Button
            size="sm"
            className="flex-1 sm:flex-none"
            disabled={isLoading || !product.available}
            onClick={() => void add(product, defaultVariant(product))}
          >
            <ShoppingBag />
            Add to Cart
          </Button>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="flex-1 px-2"
              onClick={() => onQuickView(product.handle)}
            >
              <Eye />
              Quick View
            </Button>
            <Button
              size="sm"
              variant={compared ? "secondary" : "outline"}
              className={cn("px-2", compared && "border border-signal text-signal")}
              aria-pressed={compared}
              aria-label={`Compare ${product.title}`}
              onClick={() => onToggleCompare(product.handle)}
            >
              <GitCompareArrows />
              <span className={list ? "sr-only" : "hidden min-[420px]:inline sm:hidden xl:inline"}>
                Compare
              </span>
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
