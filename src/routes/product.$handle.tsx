import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { ProductDetail } from "@/components/store/ProductDetail";
import { productsQueryOptions } from "@/lib/shopify";

export const Route = createFileRoute("/product/$handle")({
  loader: async ({ context, params }) => {
    const products = await context.queryClient.ensureQueryData(productsQueryOptions);
    const product = products.find((p) => p.handle === params.handle);
    if (!product) throw notFound();
    return { title: product.title, description: product.description, image: product.images[0]?.url };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Product — Velora Goods" }, { name: "robots", content: "noindex" }] };
    }
    const description = loaderData.description.slice(0, 155);
    return {
      meta: [
        { title: `${loaderData.title} — Velora Goods` },
        { name: "description", content: description },
        { property: "og:title", content: `${loaderData.title} — Velora Goods` },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData.image
          ? [
              { property: "og:image", content: loaderData.image },
              { name: "twitter:image", content: loaderData.image },
            ]
          : []),
      ],
    };
  },
  component: ProductPage,
  errorComponent: ProductError,
  notFoundComponent: ProductMissing,
});

function ProductError({ error }: ErrorComponentProps) {
  console.error(error);
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-xl font-semibold">This product didn't load</h1>
      <Link to="/" className="mt-4 inline-block text-sm underline">
        Back to the catalog
      </Link>
    </div>
  );
}

function ProductMissing() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-xl font-semibold">Product not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">It may have been removed from the store.</p>
      <Link to="/" className="mt-4 inline-block text-sm underline">
        Back to the catalog
      </Link>
    </div>
  );
}

function ProductPage() {
  const { handle } = Route.useParams();
  const { data: products } = useSuspenseQuery(productsQueryOptions);
  const product = products.find((p) => p.handle === handle);
  if (!product) return <ProductMissing />;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1 text-xs text-muted-foreground">
        <Link to="/" className="hover:text-foreground">
          Catalog
        </Link>
        <ChevronRight className="size-3" />
        <Link to="/" search={{ cat: product.category }} hash="catalog" className="hover:text-foreground">
          {product.category}
        </Link>
        <ChevronRight className="size-3" />
        <span className="truncate text-foreground">{product.title}</span>
      </nav>
      <ProductDetail key={product.id} product={product} heading="h1" />
    </main>
  );
}
