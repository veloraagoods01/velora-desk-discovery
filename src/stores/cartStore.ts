import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import {
  addCartLine,
  createCart,
  fetchCart,
  removeCartLine,
  setCartBuyerEmail,
  setCartDiscount,
  setCartNote,
  updateCartLine,
  type CartResult,
  type CartSnapshot,
} from "@/lib/shopify";

export type CartItem = {
  lineId: string | null;
  variantId: string;
  handle: string;
  title: string;
  variantTitle: string;
  image: string | null;
  /** Unit price in the store currency (UZS). */
  price: number;
  quantity: number;
};

export type NewCartItem = Omit<CartItem, "lineId">;

/** Where the shopper's latest order is: nothing sent, sent to checkout, or paid. */
export type OrderStage = "none" | "checkout" | "paid";

type ActionResult = { ok: boolean; error?: string };

type CartStore = {
  items: CartItem[];
  cartId: string | null;
  checkoutUrl: string | null;
  total: number | null;
  promo: { code: string; applicable: boolean } | null;
  orderStage: OrderStage;
  isLoading: boolean;
  isSyncing: boolean;
  addItem: (item: NewCartItem) => Promise<ActionResult>;
  updateQuantity: (variantId: string, quantity: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
  applyPromo: (code: string) => Promise<ActionResult>;
  removePromo: () => Promise<void>;
  saveDelivery: (email: string, note: string) => Promise<ActionResult>;
  markCheckoutStarted: () => void;
  clearCart: () => void;
  syncCart: () => Promise<void>;
};

const EMPTY = { items: [], cartId: null, checkoutUrl: null, total: null, promo: null };

/** Keep only the lines Shopify still has, with its line ids and quantities. */
function reconcile(items: CartItem[], cart: CartSnapshot): CartItem[] {
  return items.flatMap((item) => {
    const line = cart.lines.find((l) => l.variantId === item.variantId);
    return line ? [{ ...item, lineId: line.lineId, quantity: line.quantity }] : [];
  });
}

function fail(result: CartResult): ActionResult {
  return result.ok ? { ok: true } : { ok: false, error: result.error };
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => {
      const apply = (items: CartItem[], cart: CartSnapshot) => {
        const next = reconcile(items, cart);
        if (next.length === 0) {
          set(EMPTY);
          return;
        }
        set({
          items: next,
          cartId: cart.id,
          checkoutUrl: cart.checkoutUrl,
          total: cart.total,
          promo: cart.promo,
        });
      };

      const run = async (work: () => Promise<CartResult>, items?: () => CartItem[]) => {
        set({ isLoading: true });
        try {
          const result = await work();
          if (result.ok) apply(items ? items() : get().items, result.cart);
          else if (result.notFound) set(EMPTY);
          return result;
        } catch (error) {
          console.error("Cart request failed:", error);
          const failed: CartResult = {
            ok: false,
            notFound: false,
            error: "We couldn't reach the store. Please try again.",
          };
          return failed;
        } finally {
          set({ isLoading: false });
        }
      };

      return {
        ...EMPTY,
        orderStage: "none",
        isLoading: false,
        isSyncing: false,

        addItem: async (item) => {
          // Never overwrite a saved cart that has not been read yet.
          if (!useCartStore.persist?.hasHydrated()) await useCartStore.persist?.rehydrate();
          const withNew = () => {
            const current = get().items;
            return current.some((i) => i.variantId === item.variantId)
              ? current
              : [...current, { ...item, lineId: null }];
          };
          const attempt = () => {
            const { cartId, items } = get();
            const existing = items.find((i) => i.variantId === item.variantId);
            if (!cartId) return createCart(item.variantId, item.quantity);
            if (existing?.lineId) {
              return updateCartLine(cartId, existing.lineId, existing.quantity + item.quantity);
            }
            return addCartLine(cartId, item.variantId, item.quantity);
          };
          let result = await run(attempt, withNew);
          // The saved cart expired: start a fresh one with this item.
          if (!result.ok && result.notFound) result = await run(attempt, withNew);
          if (result.ok) set({ orderStage: "none" });
          return fail(result);
        },

        updateQuantity: async (variantId, quantity) => {
          if (quantity <= 0) {
            await get().removeItem(variantId);
            return;
          }
          const { items, cartId } = get();
          const lineId = items.find((i) => i.variantId === variantId)?.lineId;
          if (!lineId || !cartId) return;
          await run(() => updateCartLine(cartId, lineId, quantity));
        },

        removeItem: async (variantId) => {
          const { items, cartId } = get();
          const lineId = items.find((i) => i.variantId === variantId)?.lineId;
          if (!lineId || !cartId) return;
          await run(() => removeCartLine(cartId, lineId));
        },

        applyPromo: async (code) => {
          const { cartId } = get();
          if (!cartId) return { ok: false, error: "Add an item first." };
          const result = await run(() => setCartDiscount(cartId, [code.trim()]));
          if (!result.ok) return fail(result);
          if (!result.cart.promo?.applicable) {
            await run(() => setCartDiscount(cartId, []));
            return { ok: false, error: "That code isn't valid for this cart." };
          }
          return { ok: true };
        },

        removePromo: async () => {
          const { cartId } = get();
          if (cartId) await run(() => setCartDiscount(cartId, []));
        },

        saveDelivery: async (email, note) => {
          const { cartId } = get();
          if (!cartId) return { ok: false, error: "Your cart is empty." };
          const identity = await run(() => setCartBuyerEmail(cartId, email));
          if (!identity.ok) return fail(identity);
          return fail(await run(() => setCartNote(cartId, note)));
        },

        markCheckoutStarted: () => set({ orderStage: "checkout" }),

        clearCart: () => set(EMPTY),

        syncCart: async () => {
          const { cartId, isSyncing, items, orderStage } = get();
          if (!cartId || isSyncing) return;
          set({ isSyncing: true });
          try {
            const cart = await fetchCart(cartId);
            if (cart === undefined) return; // store outage: keep the local cart
            if (cart === null || cart.totalQuantity === 0) {
              // Shopify drops a cart once its checkout is paid.
              set({ ...EMPTY, orderStage: orderStage === "checkout" ? "paid" : orderStage });
            } else {
              apply(items, cart);
            }
          } catch (error) {
            console.error("Failed to sync cart with Shopify:", error);
          } finally {
            set({ isSyncing: false });
          }
        },
      };
    },
    {
      name: "velora-cart",
      storage: createJSONStorage(() => localStorage),
      // Loaded after mount by useCartSync so the first render matches the server's.
      skipHydration: true,
      partialize: (state) => ({
        items: state.items,
        cartId: state.cartId,
        checkoutUrl: state.checkoutUrl,
        total: state.total,
        promo: state.promo,
        orderStage: state.orderStage,
      }),
    },
  ),
);
