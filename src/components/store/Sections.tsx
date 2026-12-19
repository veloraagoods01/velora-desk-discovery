import { BadgeCheck, Camera, Clapperboard, Lock, RotateCcw, Truck } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";

import { EmptyStars } from "./ProductCard";
import { DM_HANDLE, DM_URL } from "./ProductDetail";

const PROTECTION = [
  { Icon: Lock, title: "Secure checkout", body: "Payments run through Shopify's encrypted checkout." },
  { Icon: BadgeCheck, title: "Verified suppliers", body: "Every seller is checked before listing." },
  { Icon: Truck, title: "Tracked delivery", body: "A tracking link is emailed when your order ships." },
  { Icon: RotateCcw, title: "Buyer protection", body: "Message us if an item arrives damaged or wrong." },
];

export function TrustBadges() {
  return (
    <section aria-label="Buyer protection" className="border-y border-border">
      <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-px bg-border lg:grid-cols-4">
        {PROTECTION.map(({ Icon, title, body }) => (
          <li key={title} className="flex gap-3 bg-background px-4 py-6">
            <Icon className="mt-0.5 size-5 shrink-0 text-signal" />
            <div className="min-w-0">
              <p className="text-sm font-medium">{title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Reviews() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14">
      <p className="label-caps text-muted-foreground">Verified reviews</p>
      <h2 className="mt-1 text-2xl font-semibold">What buyers say</h2>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {[0, 1, 2].map((slot) => (
          <div
            key={slot}
            className="flex flex-col gap-3 rounded-lg border border-dashed border-border p-5"
          >
            <div className="grid aspect-video place-items-center rounded-md bg-card text-muted-foreground">
              <Camera className="size-6" />
            </div>
            <EmptyStars />
            <p className="text-sm text-muted-foreground">
              {slot === 0
                ? "No reviews yet. Reviews and photos from verified buyers will appear here."
                : "Waiting for the first buyer photos."}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

const FAQ = [
  {
    q: "How do I order?",
    a: `Add items to your cart and pay through the secure checkout, or message @${DM_HANDLE} on Instagram and we'll place the order with you.`,
  },
  {
    q: "How does bulk pricing work?",
    a: "Orders of 5–19 pcs of one item get 8% off, and 20 pcs or more get 15% off. Send us the item and quantity by DM and we'll confirm the quote.",
  },
  {
    q: "Which currency will I pay in?",
    a: "The store charges in Uzbek so'm. The USD view is an approximate conversion to help you compare.",
  },
  {
    q: "When will my order ship?",
    a: "Each product shows its dispatch time: 24 hours or 3 days from payment. You'll get a tracking link by email once it leaves.",
  },
  {
    q: "Can I use a promo code?",
    a: "Yes. Enter it in the cart before checkout. VELORA10 takes 10% off any order.",
  },
];

export function Faq() {
  return (
    <section className="mx-auto grid max-w-7xl gap-8 px-4 py-14 lg:grid-cols-[1fr_2fr]">
      <div>
        <p className="label-caps text-muted-foreground">FAQ</p>
        <h2 className="mt-1 text-2xl font-semibold">Before you order</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Still unsure? Message{" "}
          <a href={DM_URL} target="_blank" rel="noopener noreferrer" className="text-foreground underline">
            @{DM_HANDLE}
          </a>
          .
        </p>
      </div>
      <Accordion type="single" collapsible className="rounded-lg border border-border bg-card px-5">
        {FAQ.map((item) => (
          <AccordionItem key={item.q} value={item.q} className="last:border-b-0">
            <AccordionTrigger className="text-left text-sm">{item.q}</AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground">{item.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

export function ReelsBanner() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-14">
      <div className="flex flex-col items-start gap-5 rounded-xl border border-signal/30 bg-signal/10 p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="grid size-12 shrink-0 place-items-center rounded-full bg-signal text-signal-foreground">
          <Clapperboard className="size-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold sm:text-2xl">
            Saw it on Reels? Comment <span className="text-signal">HUB</span>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Comment “HUB” under our Reel and we'll DM you the link to the ACASIS hub.
          </p>
        </div>
        <Button size="lg" asChild>
          <a href={`https://www.instagram.com/${DM_HANDLE}/`} target="_blank" rel="noopener noreferrer">
            Open @{DM_HANDLE}
          </a>
        </Button>
      </div>
    </section>
  );
}
