import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { useState } from "react";

import { Catalog } from "@/components/store/Catalog";
import { CategoryStrip } from "@/components/store/CategoryStrip";
import { Hero } from "@/components/store/Hero";
import { ProductDetail } from "@/components/store/ProductDetail";
import { Faq, ReelsBanner, Reviews, TrustBadges } from "@/components/store/Sections";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { mergeSearch, parseCatalogSearch, type CatalogPatch } from "@/lib/search";
import { productsQueryOptions } from "@/lib/shopify";

const HERO_HANDLE = "acasis-10-port-powered-usb-hub";

// The home route ships no og:image, so serve-time hosting can inject the project's social preview.
export const Route = createFileRoute("/")({
  validateSearch: (raw: Record<string, unknown>) => parseCatalogSearch(raw),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQueryOptions),
  head: () => ({
    meta: [
      { title: "Velora Goods — Desk setup gear from verified suppliers" },
      {
        name: "description",
        content:
          "Powered USB hubs, laptop coolers, mechanical keyboards and desk accessories. Single pieces or wholesale tiers, with secure checkout.",
      },
      { property: "og:title", content: "Velora Goods — Desk setup gear from verified suppliers" },
      {
        property: "og:description",
        content: "Hubs, cooling, keyboards and desk accessories with bulk pricing from 5 pcs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: CatalogError,
  notFoundComponent: () => <p className="p-10 text-center text-muted-foreground">Page not found.</p>,
});

function CatalogError({ error, reset }: ErrorComponentProps) {
  console.error(error);
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-xl font-semibold">The catalog didn't load</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        We couldn't reach the store. Please try again in a moment.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 cursor-pointer rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
      >
        Try again
      </button>
    </div>
  );
}

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: products } = useSuspenseQuery(productsQueryOptions);
  const [quickView, setQuickView] = useState<string | null>(null);

  const setSearch = (patch: CatalogPatch) =>
    void navigate({
      to: ".",
      search: (prev) => mergeSearch(prev, patch),
      replace: true,
      resetScroll: false,
    });

  const viewed = products.find((p) => p.handle === quickView);

  return (
    <main>
      <CategoryStrip search={search} setSearch={setSearch} products={products} />
      <Hero
        product={products.find((p) => p.handle === HERO_HANDLE)}
        onQuickView={setQuickView}
        setSearch={setSearch}
      />
      <Catalog
        products={products}
        search={search}
        setSearch={setSearch}
        onQuickView={setQuickView}
      />
      <TrustBadges />
      <Reviews />
      <Faq />
      <ReelsBanner />

      <Dialog open={viewed !== undefined} onOpenChange={(open) => !open && setQuickView(null)}>
        <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto bg-card p-5 data-[state=closed]:ease-expo data-[state=open]:duration-500 data-[state=open]:ease-spring sm:p-7">
          <DialogTitle className="sr-only">Quick view</DialogTitle>
          <DialogDescription className="sr-only">Product details and options</DialogDescription>
          {viewed && <ProductDetail key={viewed.id} product={viewed} heading="h2" />}
        </DialogContent>
      </Dialog>
    </main>
  );
}
