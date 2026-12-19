import { ArrowLeft, Check, ExternalLink, Loader2, Minus, Plus, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatPrice } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { useCartStore, type OrderStage } from "@/stores/cartStore";
import { useUiStore, type CartStep } from "@/stores/uiStore";

const DELIVERY = [
  { id: "Standard delivery", eta: "5–8 days" },
  { id: "Express courier", eta: "2–3 days" },
  { id: "Pickup point", eta: "Collect near you" },
] as const;

const STEPS: { id: CartStep; label: string }[] = [
  { id: "cart", label: "Cart" },
  { id: "delivery", label: "Checkout" },
  { id: "status", label: "Order status" },
];

export function CartDrawer() {
  const open = useUiStore((s) => s.cartOpen);
  const setOpen = useUiStore((s) => s.setCartOpen);
  const step = useUiStore((s) => s.cartStep);
  const setStep = useUiStore((s) => s.setCartStep);
  const syncCart = useCartStore((s) => s.syncCart);
  const count = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));

  useEffect(() => {
    if (open) void syncCart();
  }, [open, syncCart]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="flex h-full w-full flex-col gap-0 bg-card p-0 after:absolute after:inset-y-0 after:left-full after:w-6 after:bg-card data-[state=closed]:ease-expo data-[state=open]:duration-600 data-[state=open]:ease-spring sm:max-w-md">
        <SheetHeader className="border-b border-border px-5 py-4 text-left">
          <SheetTitle className="font-display">Your order</SheetTitle>
          <SheetDescription>
            {count === 0 ? "Your cart is empty" : `${count} ${count === 1 ? "item" : "items"} in your cart`}
          </SheetDescription>
          <div className="flex gap-1 pt-2" role="tablist" aria-label="Order steps">
            {STEPS.map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={step === s.id}
                disabled={s.id === "delivery" && count === 0}
                onClick={() => setStep(s.id)}
                className={cn(
                  "flex-1 cursor-pointer rounded-md border px-2 py-1.5 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                  step === s.id
                    ? "border-foreground bg-foreground text-background"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </SheetHeader>

        {step === "cart" && <CartStepView />}
        {step === "delivery" && <DeliveryStepView />}
        {step === "status" && <StatusStepView />}
      </SheetContent>
    </Sheet>
  );
}

function Totals() {
  const currency = useUiStore((s) => s.currency);
  const items = useCartStore((s) => s.items);
  const total = useCartStore((s) => s.total);
  const promo = useCartStore((s) => s.promo);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const due = total ?? subtotal;
  const discount = Math.max(0, subtotal - due);

  return (
    <dl className="space-y-1.5 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted-foreground">Subtotal</dt>
        <dd className="font-mono">{formatPrice(subtotal, currency)}</dd>
      </div>
      {promo?.applicable && discount > 0 && (
        <div className="flex justify-between text-signal">
          <dt>Promo {promo.code}</dt>
          <dd className="font-mono">−{formatPrice(discount, currency)}</dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt className="text-muted-foreground">Shipping</dt>
        <dd className="text-muted-foreground">Calculated at checkout</dd>
      </div>
      <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
        <dt>Total</dt>
        <dd className="font-mono">{formatPrice(due, currency)}</dd>
      </div>
      {currency === "USD" && (
        <p className="text-xs text-muted-foreground">
          Approximate. You pay {formatPrice(due, "UZS")} at checkout.
        </p>
      )}
    </dl>
  );
}

function CartStepView() {
  const currency = useUiStore((s) => s.currency);
  const setStep = useUiStore((s) => s.setCartStep);
  const setOpen = useUiStore((s) => s.setCartOpen);
  const { items, isLoading, promo, updateQuantity, removeItem, applyPromo, removePromo } =
    useCartStore();
  const [code, setCode] = useState("");
  const [promoError, setPromoError] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <ShoppingBag className="size-10 text-muted-foreground" />
        <p className="font-display text-lg font-semibold">Your cart is empty</p>
        <p className="text-sm text-muted-foreground">Add a product to start an order.</p>
        <Button variant="outline" onClick={() => setOpen(false)}>
          Continue shopping
        </Button>
      </div>
    );
  }

  const onPromo = async (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim()) return;
    const result = await applyPromo(code);
    setPromoError(result.ok ? null : (result.error ?? "That code didn't work."));
    if (result.ok) setCode("");
  };

  return (
    <>
      <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto px-5">
        {items.map((item) => (
          <li key={item.variantId} className="flex gap-3 py-4">
            <div className="size-16 shrink-0 overflow-hidden rounded-md border border-border bg-background">
              {item.image && <img src={item.image} alt="" className="size-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{item.title}</p>
              {item.variantTitle && item.variantTitle !== "Default Title" && (
                <p className="truncate text-xs text-muted-foreground">{item.variantTitle}</p>
              )}
              <p className="mt-1 font-mono text-sm">{formatPrice(item.price, currency)}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end justify-between">
              <button
                type="button"
                aria-label={`Remove ${item.title}`}
                disabled={isLoading}
                onClick={() => void removeItem(item.variantId)}
                className="cursor-pointer text-muted-foreground hover:text-destructive disabled:opacity-40"
              >
                <Trash2 className="size-4" />
              </button>
              <div className="flex items-center rounded-md border border-border">
                <button
                  type="button"
                  aria-label={`Decrease quantity of ${item.title}`}
                  disabled={isLoading}
                  onClick={() => void updateQuantity(item.variantId, item.quantity - 1)}
                  className="grid size-7 cursor-pointer place-items-center disabled:opacity-40"
                >
                  <Minus className="size-3" />
                </button>
                <span className="w-7 text-center font-mono text-sm" aria-label="Quantity">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  aria-label={`Increase quantity of ${item.title}`}
                  disabled={isLoading}
                  onClick={() => void updateQuantity(item.variantId, item.quantity + 1)}
                  className="grid size-7 cursor-pointer place-items-center disabled:opacity-40"
                >
                  <Plus className="size-3" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="space-y-4 border-t border-border bg-card px-5 py-4">
        {promo?.applicable ? (
          <div className="flex items-center justify-between rounded-md border border-signal/40 bg-signal/10 px-3 py-2 text-sm">
            <span className="flex items-center gap-2 text-signal">
              <Tag className="size-4" />
              {promo.code} applied
            </span>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => void removePromo()}
              className="cursor-pointer text-xs text-muted-foreground hover:text-foreground"
            >
              Remove
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void onPromo(e)}>
            <div className="flex gap-2">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Promo code"
                aria-label="Promo code"
                className="bg-background font-mono text-sm"
              />
              <Button type="submit" variant="outline" disabled={isLoading || !code.trim()}>
                Apply
              </Button>
            </div>
            {promoError && (
              <p role="alert" className="mt-1.5 text-xs text-destructive">
                {promoError}
              </p>
            )}
          </form>
        )}
        <Totals />
        <Button size="lg" className="w-full" disabled={isLoading} onClick={() => setStep("delivery")}>
          {isLoading ? <Loader2 className="animate-spin" /> : "Continue to checkout"}
        </Button>
      </div>
    </>
  );
}

function DeliveryStepView() {
  const setStep = useUiStore((s) => s.setCartStep);
  const { items, isLoading, checkoutUrl, saveDelivery, markCheckoutStarted } = useCartStore();
  const [method, setMethod] = useState<string>(DELIVERY[0].id);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-muted-foreground">
        Add a product to your cart to check out.
      </div>
    );
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    const note = [`Delivery preference: ${method}`, `Name: ${name.trim()}`, `Phone: ${phone.trim()}`]
      .join("\n")
      .slice(0, 500);
    const result = await saveDelivery(email.trim(), note);
    if (!result.ok || !checkoutUrl) {
      setError(result.error ?? "We couldn't start checkout. Please try again.");
      return;
    }
    setError(null);
    markCheckoutStarted();
    window.open(checkoutUrl, "_blank");
    setStep("status");
    toast.success("Checkout opened in a new tab");
  };

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
        <button
          type="button"
          onClick={() => setStep("cart")}
          className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to cart
        </button>

        <fieldset>
          <legend className="label-caps mb-2 text-muted-foreground">Shipping method</legend>
          <RadioGroup value={method} onValueChange={setMethod} className="gap-2">
            {DELIVERY.map((d) => (
              <Label
                key={d.id}
                htmlFor={`ship-${d.id}`}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 font-normal",
                  method === d.id ? "border-foreground" : "border-border",
                )}
              >
                <RadioGroupItem id={`ship-${d.id}`} value={d.id} />
                <span className="flex-1 text-sm">{d.id}</span>
                <span className="text-xs text-muted-foreground">{d.eta}</span>
              </Label>
            ))}
          </RadioGroup>
          <p className="mt-2 text-xs text-muted-foreground">
            We pass your preference to the store. Final options and rates are confirmed at payment.
          </p>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="label-caps mb-2 text-muted-foreground">Contact details</legend>
          <div className="space-y-1.5">
            <Label htmlFor="checkout-name">Full name</Label>
            <Input
              id="checkout-name"
              required
              maxLength={100}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-background"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="checkout-email">Email</Label>
            <Input
              id="checkout-email"
              type="email"
              required
              maxLength={200}
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-background"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="checkout-phone">Phone</Label>
            <Input
              id="checkout-phone"
              type="tel"
              required
              maxLength={30}
              autoComplete="tel"
              placeholder="+998"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="bg-background"
            />
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>

      <div className="space-y-4 border-t border-border px-5 py-4">
        <Totals />
        <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
          {isLoading ? (
            <Loader2 className="animate-spin" />
          ) : (
            <>
              <ExternalLink />
              Pay securely with Shopify
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

const TIMELINE = [
  { title: "Cart ready", body: "Your items and promo code are saved." },
  { title: "Payment", body: "Completed in the secure Shopify checkout tab." },
  { title: "Packed", body: "The supplier checks and packs your order." },
  { title: "Shipped", body: "A tracking link is emailed to you." },
  { title: "Delivered", body: "Arrives by your chosen delivery method." },
];

function currentIndex(stage: OrderStage, hasItems: boolean): number {
  if (stage === "paid") return 2;
  if (stage === "checkout") return 1;
  return hasItems ? 0 : -1;
}

function StatusStepView() {
  const setStep = useUiStore((s) => s.setCartStep);
  const setOpen = useUiStore((s) => s.setCartOpen);
  const { items, orderStage, checkoutUrl } = useCartStore();
  const current = currentIndex(orderStage, items.length > 0);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
      <p className="text-sm text-muted-foreground">
        {current === -1 && "No order in progress. This is how an order moves once you place one."}
        {current === 0 && "Your cart is ready. Continue to checkout to place the order."}
        {current === 1 && "Waiting for payment. Finish it in the Shopify checkout tab."}
        {current === 2 && "Payment received. Thank you! Updates will arrive by email."}
      </p>

      <ol className="mt-5">
        {TIMELINE.map((entry, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={entry.title} className="relative flex gap-3 pb-6 last:pb-0">
              {i < TIMELINE.length - 1 && (
                <span
                  className={cn("absolute left-3 top-6 h-full w-px", done ? "bg-signal" : "bg-border")}
                />
              )}
              <span
                className={cn(
                  "relative grid size-6 shrink-0 place-items-center rounded-full border font-mono text-[10px]",
                  done && "border-signal bg-signal text-signal-foreground",
                  active && "border-foreground bg-foreground text-background",
                  !done && !active && "border-border text-muted-foreground",
                )}
              >
                {done ? <Check className="size-3.5" /> : i + 1}
              </span>
              <div>
                <p className={cn("text-sm font-medium", !done && !active && "text-muted-foreground")}>
                  {entry.title}
                  {active && <span className="label-caps ml-2 text-signal">Now</span>}
                </p>
                <p className="text-xs text-muted-foreground">{entry.body}</p>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 space-y-2">
        {current === 1 && checkoutUrl && (
          <Button className="w-full" onClick={() => window.open(checkoutUrl, "_blank")}>
            <ExternalLink />
            Open checkout again
          </Button>
        )}
        {current === 0 && (
          <Button className="w-full" onClick={() => setStep("delivery")}>
            Continue to checkout
          </Button>
        )}
        {current !== 0 && current !== 1 && (
          <Button variant="outline" className="w-full" onClick={() => setOpen(false)}>
            Continue shopping
          </Button>
        )}
      </div>
    </div>
  );
}
