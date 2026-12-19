import { BadgeCheck, MessageCircle, Minus, Plus, ShoppingBag, Truck } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { shipSpeed } from "@/lib/catalog";
import { discountPercent, formatPrice, tierFor, tierPrice, TIERS } from "@/lib/pricing";
import type { Product } from "@/lib/shopify";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/uiStore";

import { EmptyStars } from "./ProductCard";
import { useAddToCart } from "./useAddToCart";

export const DM_HANDLE = "veloragoods.store";
export const DM_URL = `https://ig.me/m/${DM_HANDLE}`;

function firstChoice(product: Product): Record<string, string> {
  const start = product.variants.find((v) => v.available) ?? product.variants[0];
  return Object.fromEntries((start?.options ?? []).map((o) => [o.name, o.value]));
}

export function ProductDetail({ product, heading }: { product: Product; heading: "h1" | "h2" }) {
  const currency = useUiStore((s) => s.currency);
  const { add, isLoading } = useAddToCart();
  const [choice, setChoice] = useState(() => firstChoice(product));
  const [qty, setQty] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);

  const variant =
    product.variants.find((v) => v.options.every((o) => choice[o.name] === o.value)) ??
    product.variants[0];
  const price = variant?.price ?? product.price;
  const compareAt = variant?.compareAt ?? null;
  const off = discountPercent(price, compareAt);
  const tier = tierFor(qty);
  const image = product.images[imageIndex] ?? product.images[0];
  const speed = shipSpeed(product);
  const Heading = heading;

  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-8">
      <div className="min-w-0">
        <div className="aspect-square overflow-hidden rounded-lg border border-border bg-background">
          {image && <img src={image.url} alt={image.alt} className="size-full object-cover" />}
        </div>
        {product.images.length > 1 && (
          <div className="mt-3 flex gap-2">
            {product.images.map((img, i) => (
              <button
                key={img.url}
                type="button"
                aria-label={`Show photo ${i + 1}`}
                aria-pressed={i === imageIndex}
                onClick={() => setImageIndex(i)}
                className={cn(
                  "size-16 cursor-pointer overflow-hidden rounded-md border",
                  i === imageIndex ? "border-foreground" : "border-border opacity-60",
                )}
              >
                <img src={img.url} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <BadgeCheck className="size-4 text-signal" />
          {product.vendor} · Verified supplier
        </p>
        <Heading className="mt-2 text-2xl font-semibold leading-tight">{product.title}</Heading>
        <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <EmptyStars />
          No reviews yet
        </p>

        <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-display text-3xl font-semibold">{formatPrice(price, currency)}</span>
          {compareAt !== null && off > 0 && (
            <>
              <span className="text-sm text-muted-foreground line-through">
                {formatPrice(compareAt, currency)}
              </span>
              <span className="rounded bg-signal px-1.5 py-0.5 font-mono text-xs font-semibold text-signal-foreground">
                −{off}%
              </span>
            </>
          )}
        </div>
        {currency === "USD" && (
          <p className="mt-1 text-xs text-muted-foreground">
            Approximate. Checkout charges {formatPrice(price, "UZS")}.
          </p>
        )}

        <div className="mt-5 space-y-4">
          {product.options.map((option) => (
            <div key={option.name}>
              <p className="label-caps mb-2 text-muted-foreground">
                {option.name}: <span className="text-foreground">{choice[option.name]}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {option.values.map((value) => {
                  const active = choice[option.name] === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setChoice((c) => ({ ...c, [option.name]: value }))}
                      className={cn(
                        "cursor-pointer rounded-md border px-3 py-1.5 text-sm transition-colors",
                        active
                          ? "border-foreground bg-foreground text-background"
                          : "border-border hover:border-ring",
                      )}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <caption className="label-caps border-b border-border bg-background px-3 py-2 text-left text-muted-foreground">
              Quantity pricing
            </caption>
            <tbody>
              {TIERS.map((t) => (
                <tr
                  key={t.id}
                  className={cn("border-b border-border last:border-b-0", t.id === tier.id && "bg-accent")}
                >
                  <td className="px-3 py-2">{t.label}</td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {t.off === 0 ? "List price" : `${t.off}% off`}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {formatPrice(tierPrice(price, t.id), currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {tier.off > 0
            ? `For ${qty} pcs, order via DM to get ${tier.off}% off. Cart checkout charges the list price.`
            : "Bulk prices from 5 pcs are confirmed by DM."}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex h-10 items-center rounded-md border border-border">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={qty <= 1}
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="grid h-full w-10 cursor-pointer place-items-center disabled:opacity-40"
            >
              <Minus className="size-4" />
            </button>
            <input
              aria-label="Quantity"
              inputMode="numeric"
              value={qty}
              onChange={(e) => {
                const next = Number.parseInt(e.target.value, 10);
                setQty(Number.isFinite(next) ? Math.min(999, Math.max(1, next)) : 1);
              }}
              className="h-full w-12 bg-transparent text-center font-mono text-sm outline-hidden"
            />
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQty((q) => Math.min(999, q + 1))}
              className="grid h-full w-10 cursor-pointer place-items-center"
            >
              <Plus className="size-4" />
            </button>
          </div>
          {variant?.available ? (
            speed && (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Truck className="size-4" />
                {speed === "24h" ? "Ships in 24 hours" : "Ships in 3 days"}
              </span>
            )
          ) : (
            <span className="text-xs text-destructive">This option is out of stock</span>
          )}
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Button
            size="lg"
            className="px-4"
            disabled={isLoading || !variant?.available}
            onClick={() => void add(product, variant, qty)}
          >
            <ShoppingBag />
            Add to Cart
          </Button>
          <Button size="lg" variant="outline" className="px-4" asChild>
            <a href={DM_URL} target="_blank" rel="noopener noreferrer">
              <MessageCircle />
              Order via DM (@{DM_HANDLE})
            </a>
          </Button>
        </div>

        <Tabs defaultValue="specs" className="mt-6">
          <TabsList className="grid h-auto w-full grid-cols-4 bg-background">
            <TabsTrigger value="specs">Specs</TabsTrigger>
            <TabsTrigger value="shipping">Shipping</TabsTrigger>
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
            <TabsTrigger value="supplier" className="px-1">
              Supplier Info
            </TabsTrigger>
          </TabsList>
          <TabsContent value="specs" className="pt-3">
            <div
              className="space-y-3 text-sm text-muted-foreground [&_li]:ml-4 [&_li]:list-disc [&_ul]:space-y-1.5"
              // Product copy comes from the store's own Shopify catalog.
              dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
            />
          </TabsContent>
          <TabsContent value="shipping" className="space-y-2 pt-3 text-sm text-muted-foreground">
            <p>
              {speed === "24h"
                ? "Leaves the warehouse within 24 hours of payment."
                : "Leaves the warehouse within 3 days of payment."}
            </p>
            <p>Delivery options and exact rates are shown at checkout before you pay.</p>
            <p>Bulk orders from 20 pcs ship on a schedule agreed by DM.</p>
          </TabsContent>
          <TabsContent value="reviews" className="pt-3 text-sm text-muted-foreground">
            <EmptyStars className="mb-2" />
            No reviews yet. Reviews from buyers will appear here.
          </TabsContent>
          <TabsContent value="supplier" className="pt-3 text-sm">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
              <dt className="text-muted-foreground">Supplier</dt>
              <dd>{product.vendor}</dd>
              <dt className="text-muted-foreground">Status</dt>
              <dd className="flex items-center gap-1.5">
                <BadgeCheck className="size-4 text-signal" />
                Verified by Velora Goods
              </dd>
              <dt className="text-muted-foreground">Minimum order</dt>
              <dd>1 pc</dd>
              <dt className="text-muted-foreground">Wholesale</dt>
              <dd>From 5 pcs, by DM quote</dd>
            </dl>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
