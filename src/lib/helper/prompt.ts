import { formatPrice, TIERS } from "@/lib/pricing";
import type { Product } from "@/lib/shopify";

const both = (uzs: number) => `${formatPrice(uzs, "UZS")} (about ${formatPrice(uzs, "USD")})`;

function priceLine(product: Product): string {
  const prices = new Set(product.variants.map((v) => v.price));
  if (prices.size <= 1) return both(product.price);
  return product.variants.map((v) => `${v.title}: ${both(v.price)}`).join("; ");
}

/** One line per product with everything the helper is allowed to state about it. */
export function catalogBrief(products: Product[]): string {
  return products
    .map((p) => {
      const options = p.options.map((o) => `${o.name}: ${o.values.join(", ")}`).join("; ");
      return [
        `- ${p.title}`,
        `category: ${p.category}`,
        `supplier: ${p.vendor}`,
        `price: ${priceLine(p)}`,
        p.available ? "in stock" : "sold out",
        options ? `options: ${options}` : "",
        `page: /product/${p.handle}`,
        `details: ${p.description}`,
      ]
        .filter(Boolean)
        .join(" | ");
    })
    .join("\n");
}

export function helperInstructions(products: Product[], shopperHasEmail: boolean): string {
  const tiers = TIERS.filter((t) => t.off > 0)
    .map((t) => `${t.label}: ${t.off}% off the list price`)
    .join(", ");
  return `You are the product helper of Velora Goods, an online shop for desk setup gear.

Answer shoppers' questions using only the CATALOG and STORE FACTS below. Be brief and concrete. When you mention a product, link its page as a markdown link, for example [Product name](/product/handle). Give prices as written in the catalog.

If the answer is not stated in the CATALOG or STORE FACTS (for example warranty, delivery times, compatibility that is not listed, restock dates, order status, returns, or products the shop does not list), do not guess and do not use outside knowledge. Call pass_to_owner once with the shopper's question, rewritten so it can be understood without this chat. Then tell the shopper their question was passed to the store team${
    shopperHasEmail ? ", who can reply to the email address on their account" : ""
  }. Do not promise a reply time. If pass_to_owner reports saved: false, say the question could not be passed on and suggest messaging @veloragoods.store on Instagram.

Greetings and questions unrelated to the shop need no hand-off: say what you can help with.

STORE FACTS
- The store charges in Uzbek so'm; dollar amounts are approximate.
- Bulk prices per piece (${tiers}) are confirmed by direct message to @veloragoods.store on Instagram; the cart charges the list price.

CATALOG
${catalogBrief(products)}`;
}
