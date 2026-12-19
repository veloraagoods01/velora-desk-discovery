import { create } from "zustand";

import type { Currency } from "@/lib/pricing";

export type CartStep = "cart" | "delivery" | "status";

type UiStore = {
  currency: Currency;
  cartOpen: boolean;
  cartStep: CartStep;
  setCurrency: (currency: Currency) => void;
  openCart: (step?: CartStep) => void;
  setCartOpen: (open: boolean) => void;
  setCartStep: (step: CartStep) => void;
};

export const useUiStore = create<UiStore>()((set) => ({
  currency: "UZS",
  cartOpen: false,
  cartStep: "cart",
  setCurrency: (currency) => set({ currency }),
  openCart: (step = "cart") => set({ cartOpen: true, cartStep: step }),
  setCartOpen: (cartOpen) => set({ cartOpen }),
  setCartStep: (cartStep) => set({ cartStep }),
}));
