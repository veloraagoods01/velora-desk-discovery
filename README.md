# Velora Desk Discovery

Build a full-featured, obsidian dark-mode marketplace & storefront web app for "Velora Goods" (inspired by Grovemade, NZXT, Linear, Uzum Market, and Alibaba).

DESIGN SYSTEM:
- Obsidian dark aesthetic: #09090B background, #121215 cards, #27272A hairline borders, crisp white text, #A1A1AA secondary labels, geometric sans-serif typography, mobile-first responsive layout.

CORE MARKETPLACE & STOREFRONT FEATURES (interactive UI):
1. Top Header:
   - "VELORA GOODS" wordmark, live search bar with category dropdown (All, Hubs, Cooling, Keyboards, Cables, Audio, Desk Mats, Lighting, Accessories), currency/region selector (USD/UZS), "Deals", "Suppliers", Account/Orders icon, and Cart drawer trigger with item count badge.
2. Category Strip & Mega-Menu:
   - Horizontal scrollable categories + filter pills (Bestsellers, Reels Picks, Bulk / Wholesale, New Arrivals, Under $50).
3. Hero & Promo Banner:
   - Spotlight on "ACASIS 10-Port Powered USB Hub" (Featured on Reels) with quick-add button, plus secondary promo cards for bundle deals and bulk pricing.
4. Full Catalog Grid (Uzum/Alibaba style):
   - Left sidebar filters (on desktop) / slide-over filter sheet (on mobile): Category, Price Range, Rating, In Stock, Shipping Speed, MOQ / Tiered Pricing (1–4 pcs, 5–19 pcs, 20+ pcs).
   - Sort bar (Most Popular, Price Low-High, Best Rated, Fast Dispatch) and view toggle (Grid / Compact List).
   - Rich product cards with image gallery dots, discount/badge tags, verified seller/supplier label, rating count, MOQ/unit price, "Quick View", "Compare", and "Add to Cart". Include ACASIS Powered USB Hub, Pro RGB Laptop Cooler, Obsidian Mechanical Keyboard, plus realistic additional desk setup items.
5. Product Detail Modal / Drawer:
   - Variant selectors (color/finish, port count, switch type, plug/adapter), tiered quantity pricing table, specs tabs (Specs, Shipping, Reviews, Supplier Info), and "Order via DM (@veloragoods.store)" + "Add to Cart".
6. Interactive Cart, Checkout & Order Tracking Drawer:
   - Quantity controls, subtotal, promo code input, shipping method selector, mock checkout form, and order status timeline.
7. Trust, Reviews, FAQ & Footer:
   - Buyer protection badges, verified reviews with photos, FAQ accordion, Reels "Comment HUB" CTA banner, and multi-column marketplace footer.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c47e195c-9608-5f91-8695-eaed91ace641).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
