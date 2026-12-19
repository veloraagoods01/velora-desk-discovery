import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck } from "lucide-react";

import { productsQueryOptions } from "@/lib/shopify";

export const Route = createFileRoute("/suppliers")({
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQueryOptions),
  head: () => ({
    meta: [
      { title: "Suppliers — Velora Goods" },
      { name: "description", content: "The verified suppliers selling on Velora Goods and what they make." },
      { property: "og:title", content: "Suppliers — Velora Goods" },
      { property: "og:description", content: "Verified suppliers of desk setup gear on Velora Goods." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Suppliers,
  errorComponent: SuppliersError,
  notFoundComponent: () => <p className="p-10 text-center text-muted-foreground">Page not found.</p>,
});

function SuppliersError({ error }: ErrorComponentProps) {
  console.error(error);
  return <p className="p-10 text-center text-muted-foreground">Suppliers didn't load. Please refresh.</p>;
}

function Suppliers() {
  const { data: products } = useSuspenseQuery(productsQueryOptions);
  const suppliers = [...new Set(products.map((p) => p.vendor))].map((name) => {
    const items = products.filter((p) => p.vendor === name);
    return { name, items, categories: [...new Set(items.map((p) => p.category))] };
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <p className="label-caps text-muted-foreground">Marketplace</p>
      <h1 className="mt-1 text-3xl font-semibold">Suppliers</h1>
      <p className="mt-2 max-w-xl text-sm text-muted-foreground">
        Every supplier is checked by Velora Goods before their products are listed.
      </p>

      {suppliers.length === 0 ? (
        <p className="mt-10 text-sm text-muted-foreground">No suppliers yet.</p>
      ) : (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {suppliers.map((supplier) => (
            <li key={supplier.name}>
              <Link
                to="/"
                search={{ sup: supplier.name }}
                hash="catalog"
                className="group flex h-full flex-col rounded-lg border border-border bg-card p-5 transition-colors hover:border-ring"
              >
                <div className="flex -space-x-3">
                  {supplier.items.slice(0, 3).map((p) => (
                    <img
                      key={p.id}
                      src={p.images[0]?.url}
                      alt=""
                      loading="lazy"
                      className="size-14 rounded-full border-2 border-card object-cover"
                    />
                  ))}
                </div>
                <h2 className="mt-4 flex items-center gap-1.5 text-lg font-semibold">
                  {supplier.name}
                  <BadgeCheck className="size-4 text-signal" />
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{supplier.categories.join(" · ")}</p>
                <p className="mt-auto flex items-center gap-1.5 pt-4 text-sm">
                  {supplier.items.length} {supplier.items.length === 1 ? "product" : "products"}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
