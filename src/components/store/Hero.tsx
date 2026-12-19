import { ArrowRight, Clapperboard, Plus } from "lucide-react";

import bulkImage from "@/assets/life-bulk.webp";
import heroImage from "@/assets/hero.webp";
import setupImage from "@/assets/life-keyboard.webp";
import { Button } from "@/components/ui/button";
import { discountPercent, formatPrice } from "@/lib/pricing";
import type { CatalogPatch } from "@/lib/search";
import type { Product } from "@/lib/shopify";
import { useUiStore } from "@/stores/uiStore";

import { defaultVariant, useAddToCart } from "./useAddToCart";

type Props = {
  product: Product | undefined;
  onQuickView: (handle: string) => void;
  setSearch: (patch: CatalogPatch) => void;
};

export function Hero({ product, onQuickView, setSearch }: Props) {
  const currency = useUiStore((s) => s.currency);
  const { add, isLoading } = useAddToCart();
  const off = product ? discountPercent(product.price, product.compareAt) : 0;
  const toCatalog = (patch: CatalogPatch) => {
    setSearch(patch);
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="mx-auto grid max-w-7xl gap-4 px-4 py-5 lg:grid-cols-3">
      <div className="relative isolate overflow-hidden rounded-xl border border-border bg-card lg:col-span-2">
        <img
          src={heroImage}
          alt="ACASIS powered USB hub on a dark desk with cables plugged in"
          width={1536}
          height={960}
          fetchPriority="high"
          className="absolute inset-0 -z-10 size-full object-cover object-right"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-background via-background/80 to-transparent" />
        <div className="flex min-h-[26rem] max-w-xl flex-col justify-end gap-4 p-6 sm:min-h-[30rem] sm:p-10">
          <span className="label-caps inline-flex w-fit items-center gap-2 rounded-full border border-signal/40 bg-signal/10 px-3 py-1 text-signal">
            <Clapperboard className="size-3.5" />
            Featured on Reels
          </span>
          <h1 className="text-3xl font-semibold leading-[1.05] sm:text-5xl">
            ACASIS 10-Port Powered USB Hub
          </h1>
          <p className="max-w-md text-sm text-muted-foreground sm:text-base">
            Ten powered ports, a switch for each one. The hub from the Reel that keeps every
            drive, camera and controller on your desk running.
          </p>
          {product ? (
            <>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-display text-2xl font-semibold">
                  {formatPrice(product.price, currency)}
                </span>
                {product.compareAt !== null && off > 0 && (
                  <>
                    <span className="text-sm text-muted-foreground line-through">
                      {formatPrice(product.compareAt, currency)}
                    </span>
                    <span className="rounded bg-signal px-1.5 py-0.5 font-mono text-xs font-semibold text-signal-foreground">
                      −{off}%
                    </span>
                  </>
                )}
              </div>
              <div className="flex flex-wrap gap-3">
                <Button
                  size="lg"
                  disabled={isLoading || !product.available}
                  onClick={() => void add(product, defaultVariant(product))}
                >
                  <Plus />
                  Quick add
                </Button>
                <Button size="lg" variant="outline" onClick={() => onQuickView(product.handle)}>
                  View details
                </Button>
              </div>
            </>
          ) : (
            <Button size="lg" className="w-fit" onClick={() => toCatalog({ cat: "Hubs" })}>
              Shop hubs
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <PromoCard
          image={setupImage}
          alt="Black keyboard, mouse and cable on a felt desk mat"
          eyebrow="Bundle deal"
          title="Build the whole desk, save 10%"
          body="Use code VELORA10 in your cart on any combination of items."
          cta="Shop bestsellers"
          onClick={() => toCatalog({ tag: "bestseller" })}
        />
        <PromoCard
          image={bulkImage}
          alt="Stack of matte black shipping boxes on a shelf"
          eyebrow="Bulk pricing"
          title="8% off from 5 pcs, 15% off from 20"
          body="Wholesale tiers for studios, offices and resellers."
          cta="See wholesale items"
          onClick={() => toCatalog({ tag: "bulk", tier: "5-19" })}
        />
      </div>
    </section>
  );
}

type PromoProps = {
  image: string;
  alt: string;
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  onClick: () => void;
};

function PromoCard({ image, alt, eyebrow, title, body, cta, onClick }: PromoProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative isolate flex min-h-52 cursor-pointer flex-col justify-end overflow-hidden rounded-xl border border-border bg-card p-5 text-left transition-colors hover:border-ring"
    >
      <img
        src={image}
        alt={alt}
        loading="lazy"
        className="absolute inset-0 -z-10 size-full object-cover opacity-70 transition-transform duration-500 group-hover:scale-105"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/70 to-transparent" />
      <span className="label-caps text-signal">{eyebrow}</span>
      <span className="mt-1 font-display text-lg font-semibold leading-tight">{title}</span>
      <span className="mt-1 text-sm text-muted-foreground">{body}</span>
      <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium">
        {cta}
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </button>
  );
}
