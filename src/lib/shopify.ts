import { queryOptions } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";

const SHOPIFY_API_VERSION = "2026-10";
const SHOPIFY_STORE_PERMANENT_DOMAIN = "1kx0-c7cai9-dx.myshopify.com";
const SHOPIFY_STOREFRONT_URL = `https://${SHOPIFY_STORE_PERMANENT_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`;
// Storefront tokens are public by design: they only read the published catalog and manage carts.
const SHOPIFY_STOREFRONT_TOKEN = "7c81814071ef342db1ea6696f493b809";

export async function storefrontApiRequest(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<unknown> {
  const response = await fetch(SHOPIFY_STOREFRONT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": SHOPIFY_STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (response.status === 402) {
    if (typeof window !== "undefined") {
      toast.error("Shopify: Payment required", {
        description:
          "The store needs an active Shopify plan before it can take orders. Upgrade it at admin.shopify.com.",
      });
    }
    return undefined;
  }
  if (!response.ok) throw new Error(`Shopify request failed (${response.status})`);

  const data: unknown = await response.json();
  const errors = z.object({ errors: z.array(z.object({ message: z.string() })) }).safeParse(data);
  if (errors.success) {
    throw new Error(`Shopify: ${errors.data.errors.map((e) => e.message).join(", ")}`);
  }
  return data;
}

/* ---------- Products ---------- */

export type ProductVariant = {
  id: string;
  title: string;
  available: boolean;
  price: number;
  compareAt: number | null;
  options: { name: string; value: string }[];
};

export type Product = {
  id: string;
  handle: string;
  title: string;
  description: string;
  descriptionHtml: string;
  vendor: string;
  category: string;
  tags: string[];
  available: boolean;
  images: { url: string; alt: string }[];
  /** Short clip from the product's Shopify media, when the store has one. */
  video?: { url: string };
  options: { name: string; values: string[] }[];
  variants: ProductVariant[];
  /** List price of the default variant, in the store currency (UZS). */
  price: number;
  compareAt: number | null;
};

const moneySchema = z.object({ amount: z.string() });

const productSchema = z.object({
  id: z.string(),
  handle: z.string(),
  title: z.string(),
  description: z.string(),
  descriptionHtml: z.string(),
  vendor: z.string(),
  productType: z.string(),
  tags: z.array(z.string()),
  availableForSale: z.boolean(),
  images: z.object({
    edges: z.array(z.object({ node: z.object({ url: z.string(), altText: z.string().nullable() }) })),
  }),
  media: z.object({
    edges: z.array(
      z.object({
        node: z.object({
          sources: z.array(z.object({ url: z.string(), mimeType: z.string() })).optional(),
        }),
      }),
    ),
  }),
  options: z.array(z.object({ name: z.string(), values: z.array(z.string()) })),
  variants: z.object({
    edges: z.array(
      z.object({
        node: z.object({
          id: z.string(),
          title: z.string(),
          availableForSale: z.boolean(),
          price: moneySchema,
          compareAtPrice: moneySchema.nullable(),
          selectedOptions: z.array(z.object({ name: z.string(), value: z.string() })),
        }),
      }),
    ),
  }),
});

const productsResponse = z.object({
  data: z.object({ products: z.object({ edges: z.array(z.object({ node: productSchema })) }) }),
});

const PRODUCTS_QUERY = `
  query GetProducts($first: Int!) {
    products(first: $first) {
      edges {
        node {
          id handle title description descriptionHtml vendor productType tags availableForSale
          images(first: 6) { edges { node { url altText } } }
          media(first: 6) { edges { node { ... on Video { sources { url mimeType } } } } }
          options { name values }
          variants(first: 30) {
            edges {
              node {
                id title availableForSale
                price { amount }
                compareAtPrice { amount }
                selectedOptions { name value }
              }
            }
          }
        }
      }
    }
  }
`;

function toProduct(node: z.infer<typeof productSchema>): Product {
  const variants = node.variants.edges.map(({ node: v }) => ({
    id: v.id,
    title: v.title,
    available: v.availableForSale,
    price: Number.parseFloat(v.price.amount),
    compareAt: v.compareAtPrice ? Number.parseFloat(v.compareAtPrice.amount) : null,
    options: v.selectedOptions,
  }));
  const first = variants[0];
  const clip = node.media.edges
    .flatMap(({ node: m }) => m.sources ?? [])
    .find((source) => source.mimeType === "video/mp4");
  return {
    id: node.id,
    handle: node.handle,
    title: node.title,
    description: node.description,
    descriptionHtml: node.descriptionHtml,
    vendor: node.vendor,
    category: node.productType,
    tags: node.tags,
    available: node.availableForSale,
    images: node.images.edges.map(({ node: img }) => ({
      url: img.url,
      alt: img.altText ?? node.title,
    })),
    ...(clip ? { video: { url: clip.url } } : {}),
    // "Title" is Shopify's placeholder option for products without choices.
    options: node.options.filter((o) => o.name !== "Title"),
    variants,
    price: first?.price ?? 0,
    compareAt: first?.compareAt ?? null,
  };
}

export async function fetchProducts(): Promise<Product[]> {
  const data = await storefrontApiRequest(PRODUCTS_QUERY, { first: 100 });
  if (!data) return [];
  return productsResponse.parse(data).data.products.edges.map(({ node }) => toProduct(node));
}

export const productsQueryOptions = queryOptions({
  queryKey: ["shopify", "products"],
  queryFn: fetchProducts,
  staleTime: 60_000,
});

/* ---------- Cart ---------- */

export type CartSnapshot = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  total: number;
  promo: { code: string; applicable: boolean } | null;
  lines: { lineId: string; variantId: string; quantity: number }[];
};

export type CartResult =
  | { ok: true; cart: CartSnapshot }
  | { ok: false; notFound: boolean; error: string };

const CART_FIELDS = `
  id checkoutUrl totalQuantity
  cost { totalAmount { amount } }
  discountCodes { code applicable }
  lines(first: 100) { edges { node { id quantity merchandise { ... on ProductVariant { id } } } } }
`;

const cartSchema = z.object({
  id: z.string(),
  checkoutUrl: z.string(),
  totalQuantity: z.number(),
  cost: z.object({ totalAmount: moneySchema }),
  discountCodes: z.array(z.object({ code: z.string(), applicable: z.boolean() })),
  lines: z.object({
    edges: z.array(
      z.object({
        node: z.object({
          id: z.string(),
          quantity: z.number(),
          merchandise: z.object({ id: z.string() }),
        }),
      }),
    ),
  }),
});

const cartPayloadSchema = z.object({
  cart: cartSchema.nullish(),
  userErrors: z.array(z.object({ message: z.string() })),
});

function formatCheckoutUrl(checkoutUrl: string): string {
  try {
    const url = new URL(checkoutUrl);
    url.searchParams.set("channel", "online_store"); // lets checkout open without the store password
    return url.toString();
  } catch {
    return checkoutUrl;
  }
}

function toSnapshot(cart: z.infer<typeof cartSchema>): CartSnapshot {
  const code = cart.discountCodes[0];
  return {
    id: cart.id,
    checkoutUrl: formatCheckoutUrl(cart.checkoutUrl),
    totalQuantity: cart.totalQuantity,
    total: Number.parseFloat(cart.cost.totalAmount.amount),
    promo: code ? { code: code.code, applicable: code.applicable } : null,
    lines: cart.lines.edges.map(({ node }) => ({
      lineId: node.id,
      variantId: node.merchandise.id,
      quantity: node.quantity,
    })),
  };
}

async function cartMutation(
  field: string,
  args: string,
  call: string,
  variables: Record<string, unknown>,
): Promise<CartResult> {
  const query = `mutation ${field}(${args}) { ${field}(${call}) { cart { ${CART_FIELDS} } userErrors { message } } }`;
  const data = await storefrontApiRequest(query, variables);
  if (!data) return { ok: false, notFound: false, error: "The store is unavailable right now." };
  const parsed = z.object({ data: z.record(z.string(), cartPayloadSchema) }).safeParse(data);
  const payload = parsed.success ? parsed.data.data[field] : undefined;
  if (!payload) return { ok: false, notFound: false, error: "Unexpected reply from the store." };
  const first = payload.userErrors[0];
  if (first) {
    const notFound = payload.userErrors.some((e) => {
      const m = e.message.toLowerCase();
      return m.includes("cart not found") || m.includes("does not exist");
    });
    return { ok: false, notFound, error: first.message };
  }
  if (!payload.cart) return { ok: false, notFound: true, error: "Cart not found." };
  return { ok: true, cart: toSnapshot(payload.cart) };
}

export const createCart = (variantId: string, quantity: number) =>
  cartMutation("cartCreate", "$input: CartInput!", "input: $input", {
    input: { lines: [{ quantity, merchandiseId: variantId }] },
  });

export const addCartLine = (cartId: string, variantId: string, quantity: number) =>
  cartMutation(
    "cartLinesAdd",
    "$cartId: ID!, $lines: [CartLineInput!]!",
    "cartId: $cartId, lines: $lines",
    { cartId, lines: [{ quantity, merchandiseId: variantId }] },
  );

export const updateCartLine = (cartId: string, lineId: string, quantity: number) =>
  cartMutation(
    "cartLinesUpdate",
    "$cartId: ID!, $lines: [CartLineUpdateInput!]!",
    "cartId: $cartId, lines: $lines",
    { cartId, lines: [{ id: lineId, quantity }] },
  );

export const removeCartLine = (cartId: string, lineId: string) =>
  cartMutation(
    "cartLinesRemove",
    "$cartId: ID!, $lineIds: [ID!]!",
    "cartId: $cartId, lineIds: $lineIds",
    { cartId, lineIds: [lineId] },
  );

export const setCartDiscount = (cartId: string, codes: string[]) =>
  cartMutation(
    "cartDiscountCodesUpdate",
    "$cartId: ID!, $discountCodes: [String!]",
    "cartId: $cartId, discountCodes: $discountCodes",
    { cartId, discountCodes: codes },
  );

export const setCartNote = (cartId: string, note: string) =>
  cartMutation("cartNoteUpdate", "$cartId: ID!, $note: String!", "cartId: $cartId, note: $note", {
    cartId,
    note,
  });

export const setCartBuyerEmail = (cartId: string, email: string) =>
  cartMutation(
    "cartBuyerIdentityUpdate",
    "$cartId: ID!, $buyerIdentity: CartBuyerIdentityInput!",
    "cartId: $cartId, buyerIdentity: $buyerIdentity",
    { cartId, buyerIdentity: { email } },
  );

/** The live cart, null when Shopify no longer has it (expired or checked out), undefined on outage. */
export async function fetchCart(cartId: string): Promise<CartSnapshot | null | undefined> {
  const data = await storefrontApiRequest(`query cart($id: ID!) { cart(id: $id) { ${CART_FIELDS} } }`, {
    id: cartId,
  });
  if (!data) return undefined;
  const parsed = z.object({ data: z.object({ cart: cartSchema.nullable() }) }).parse(data);
  return parsed.data.cart ? toSnapshot(parsed.data.cart) : null;
}
