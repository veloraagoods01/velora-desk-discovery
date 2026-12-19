import { toast } from "sonner";

import type { Product, ProductVariant } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";
import { useUiStore } from "@/stores/uiStore";

/** Adds a variant to the Shopify cart and tells the shopper what happened. */
export function useAddToCart() {
  const addItem = useCartStore((s) => s.addItem);
  const isLoading = useCartStore((s) => s.isLoading);
  const openCart = useUiStore((s) => s.openCart);

  const add = async (product: Product, variant: ProductVariant | undefined, quantity = 1) => {
    if (!variant) return;
    const result = await addItem({
      variantId: variant.id,
      handle: product.handle,
      title: product.title,
      variantTitle: variant.options.map((o) => o.value).join(" · "),
      image: product.images[0]?.url ?? null,
      price: variant.price,
      quantity,
    });
    if (result.ok) {
      toast.success(`${product.title} added to cart`, {
        action: { label: "View cart", onClick: () => openCart("cart") },
      });
    } else {
      toast.error("Couldn't add to cart", { description: result.error ?? "Please try again." });
    }
  };

  return { add, isLoading };
}

export function defaultVariant(product: Product): ProductVariant | undefined {
  return product.variants.find((v) => v.available) ?? product.variants[0];
}
