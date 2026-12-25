# Multi-Tenant WhatsApp Business SaaS — Master Research & Architecture Blueprint

> **Repository:** [`aiboys016-boop/multi-ten`](https://github.com/aiboys016-boop/multi-ten)
> **Core Vision:** *One Software. Multiple Verticals. Zero Heavy Websites Needed.*
> **Pitch:** *"Website mat banao — WhatsApp hi aapki 24×7 digital dukaan hai."*

---

## 1. Motive & Business Vision

Local Indian businesses already receive most enquiries and orders on WhatsApp, yet they manage everything manually through messy chat screenshots, notebooks, and missed replies.

This project builds a **single multi-tenant WhatsApp SaaS platform** that can be sold across **4 high-value verticals** from **one codebase, one database, and one subscription engine**:

| Vertical | Core Workflow | What They Need | Target Monthly Pricing |
| --- | --- | --- | --- |
| **Shopkeeper** *(Shoes, Clothing, Electronics, Bakeries)* | Catalog → Cart → Order → Delivery | Products, sizes/variants, cart, WhatsApp checkout, order status | ₹499 – ₹999 / mo |
| **Parlor / Salon / Clinic** | Appointment → Service → Reminder | Services, staff, time slots, booking calendar, no-show reminders | ₹999 – ₹1,999 / mo |
| **Travel Agent** | Enquiry → Quote → Package → Booking | Packages, custom fields (destination, pax, dates), deal pipeline | ₹1,999 – ₹2,499 / mo |
| **Jeweler** | Catalog → Custom Order → Karigar → Delivery | Ready catalog, custom order tracking, gold rate broadcast, karigar status | ₹2,999 – ₹4,999 / mo |

### Pitch Per Vertical
- **Shopkeeper:** *"Website mat bana. WhatsApp hi teri dukaan hai. ₹499/mo."*
- **Parlor:** *"Phone pe booking mat le. WhatsApp pe auto-book ho. No-show 60% kam. ₹999/mo."*
- **Travel Agent:** *"Enquiry WhatsApp pe aati hai na? Quote bhi wahi se bhejo, follow-up bhi wahi se. ₹1,999/mo."*
- **Jeweler:** *"Gold rate broadcast, custom order tracking, karigar update — sab WhatsApp se. ₹2,999/mo."*

---

## 2. GitHub & Reddit Research Summary

### A. Market Reality Check
- No **single free MIT open-source repository** includes everything (Dukaan-style Mini Store + variants + WhatsApp ordering + multi-tenant CRM + Razorpay/Stripe SaaS billing) out of the box.
- Existing all-in-one scripts are mostly paid PHP/Laravel CodeCanyon packages.
- Reddit consensus for selling to local merchants:
  1. Keep catalog & order UX dead simple: *Catalog → Cart → WhatsApp Order → Kanban Status Board*.
  2. Support official **Meta Cloud API** for business-critical messaging and broadcasts; treat unofficial QR (Baileys) strictly as a low-risk/starter option due to ban risk.
  3. Built-in billing, reminders, and contact retention are mandatory for recurring SaaS revenue.

### B. CRM, Storefront & Automation Repos Compared

| # | GitHub Repo | Tech Stack | Key Capabilities | Role in Our Product |
| --- | --- | --- | --- | --- |
| 1 | **[`epifive/whatsapp-crm`](https://github.com/epifive/whatsapp-crm)** *(MIT)* | Next.js 16, React 19, Prisma 7, PostgreSQL | Multi-tenant SaaS, Razorpay/Stripe/PayPal billing, super-admin panel, shared team inbox, QR (Baileys) + Meta Cloud API, visual chatbot flow builder, AI assistant (OpenAI/Gemini/Claude), campaigns | **✅ Primary Base Engine (Used Directly)** |
| 2 | **[`saidMounaim/quickcart`](https://github.com/saidMounaim/quickcart)** | Next.js 16, Prisma 7, Tailwind CSS | Instant mobile storefront for social/WhatsApp sellers, categories, product cards, sticky cart → structured WhatsApp checkout | **✅ Store Module Reference (Integrated as `/app/store` + `/store/[slug]`)** |
| 3 | `aflal123/Late90s-ecommerce` | Next.js, Neon Postgres, Prisma, Cloudinary | Simple WhatsApp-based e-commerce routing without heavy payment gateways | Reference only |
| 4 | `ArnasDon/wacrm` *(MIT)* | Next.js, TypeScript, Supabase | Clean shared inbox UI, Kanban pipeline, RAG AI | UI inspiration only (no built-in SaaS billing) |
| 5 | `ChatbotXIO/ChatbotX` | Omnichannel stack | ManyChat-style colorful visual flow builder, multi-model AI agents | Visual flow UI inspiration only |
| 6 | `bibinprathap/whatsapp-chatbot` | Node.js, LLM | Natural-language ordering (*"2 black shoes size 9 bhejo"*) → Cart | Future AI ordering bot reference |

### C. Vertical Modules Research (Phase 2 & Phase 3)

| Vertical | GitHub Repo | Tech Stack | Status & Role |
| --- | --- | --- | --- |
| **Parlor / Booking** | `dev-nikhilb/saloon-book-bot` | Python, multi-tenant, Razorpay billing, WhatsApp OTP auth, HTMX | Best reference for Phase 2 Booking module |
| **Parlor / Booking** | `mayuraggarwal7/Salon` | Django 5 + Meta Cloud API, full booking flow (service → stylist → time → confirm) | Clean booking workflow reference |
| **Parlor / Booking** | `Dev-GA-Arjun/Bookie` | Multi-tenant, QR-based, `businessId` isolation, booking slug | Production multi-tenant slug pattern |
| **Store / Catalog** | `saidMounaim/quickcart` | Next.js + Prisma, WhatsApp checkout | **Phase 1 — Integrated** |
| **CRM Base** | `epifive/whatsapp-crm` | Next.js + Prisma + PostgreSQL | **Phase 1 — Live Base** |
| **Travel** | *No strong open-source SaaS found* | Build custom on our base (packages, custom fields, pipeline, quotes) | **Phase 3** (reference paid tools like Cratio/VGraple) |
| **Jewelry** | *No strong open-source SaaS found* | Build custom on our base (custom order, karigar tracking, gold rate broadcast) | **Phase 3** (reference paid tools like WatEase/GehnaERP) |

---

## 3. Target Architecture: 1 Base + Vertical Modules

```mermaid
flowchart TD
    Base["BASE LAYER (Shared by All Verticals)\nMulti-Tenant Orgs + WhatsApp (QR & Cloud API)\nShared Inbox + AI Auto-Reply + Chatbot Flows\nRazorpay/Stripe Billing + Admin Panel\nNext.js 16 + Prisma 7 + Neon PostgreSQL"]
    Switch["tenant_type Flag on Organization\n(store | booking | travel | jewelry)"]
    Base --> Switch
    Switch --> Store["STORE Module (DONE - Phase 1)\nProducts · Variants · Categories\nCart · /store/[slug] · Orders"]
    Switch --> Booking["BOOKING Module (Phase 2)\nServices · Staff · Time Slots\nCalendar · Reminders"]
    Switch --> Travel["TRAVEL Module (Phase 3)\nPackages · Destination · Pax/Dates\nQuotes · Pipeline"]
    Switch --> Jewelry["JEWELRY Module (Phase 3)\nCatalog · Custom Order\nKarigar Tracking · Gold Rate Broadcast"]
```

### How `tenant_type` Works (Planned Next Migration)
One shared backend and database — a single field on `Organization` controls which vertical workspace loads after login:

| Org ID | Business Name | WhatsApp Number | `tenant_type` | Active Module |
| --- | --- | --- | --- | --- |
| `1` | Sharma Shoes | `919876543210` | `store` | Store (Products, Variants, Orders) |
| `2` | Glow Salon | `9198766xxxxx` | `booking` | Booking (Calendar, Staff, Slots) |
| `3` | ABC Travels | `9198767xxxxx` | `travel` | Travel (Packages, Quotes, Pipeline) |
| `4` | Kisan Gold | `9198768xxxxx` | `jewelry` | Jewelry (Catalog, Karigar, Gold Rate) |

---

## 4. What We Built & Verified (Phase 1 — Complete)

### A. Base SaaS Setup
- Cloned exact **`epifive/whatsapp-crm`** (`MIT License`) as the core multi-tenant SaaS engine.
- Connected **Neon PostgreSQL** (replaced local single-threaded `prisma dev` proxy which dropped connections on concurrent `Promise.all` dashboard queries).
- Applied all **11 base Prisma migrations**, created platform admin, and seeded **Demo Store** workspace.
- Verified **22 / 22 authenticated routes** return cleanly with zero 500s / 404s.
- Switched from dev mode to **Production Mode (`npm run build && npm start`)**, achieving **3×–7× speed gains**:
  - `/admin`: `3,070 ms` → **`436 ms`**
  - `/app/deals`: `3,080 ms` → **`814 ms`**
  - `/app/contacts`: `3,057 ms` → **`835 ms`**
- Fixed `APP_URL="http://localhost:3000"` in `.env` so redirects never hit `0.0.0.0:3000`.

### B. QuickCart Mini Digital Store Module Integration
Cloned **`saidMounaim/quickcart`** to inspect its exact Next.js + Prisma storefront model, then cleanly integrated the Store module **inside** this same Next.js + Prisma + PostgreSQL app (1 login, 1 dashboard, 1 database):

- **Database Schema (`prisma/schema.prisma`)** — synced safely to Neon PostgreSQL (purely additive, zero data loss):
  - `Store` (`orgId` unique, `slug` unique, `whatsappNumber`, `currency` default `INR`, `isActive`)
  - `StoreCategory` (`storeId + slug` unique)
  - `StoreProduct` (`price`, `compareAtPrice`, `images[]`, `variants[]`, `isAvailable`)
  - `StoreOrder` (`orderNumber` per store, `totalAmount`, `status`, customer fields)
  - `StoreOrderItem` (`productName`, `quantity`, `variant`, server-verified `price`; stays when the product is deleted)
  - `StoreOrderStatus` enum (`PENDING`, `SENT_TO_WHATSAPP`, `CONFIRMED`, `COMPLETED`, `CANCELLED`)
- **Backend API Routes:**
  - `GET/PUT /api/store` — workspace store settings & overview
  - `POST/DELETE /api/store/categories` — category management
  - `POST/PATCH/DELETE /api/store/products` — product CRUD & availability toggle
  - `PATCH /api/store/orders` — order status updates
  - `POST /api/store/media` — photo upload (JPG/PNG/WebP, max 5 MB), served by `/api/public/store-media/[orgId]/[file]`
  - `POST /api/public/store/[slug]/order` — **public checkout** that:
    - Verifies every product price **server-side from PostgreSQL** (never trusts client totals)
    - Saves `StoreOrder` + `StoreOrderItem`
    - Refuses the order with `409` and the reasons when an item, size or price has changed, so nothing is dropped silently
    - Adds new buyers to CRM **`Contact`** (`orgId + phone`); an existing contact is never renamed, and `optedInAt` is set only when the buyer ticks the offers box
    - Is rate limited per phone number, visitor and store, and refuses orders while the store is closed or the workspace is locked
    - Returns a formatted `https://wa.me/<number>?text=...` order message link
- **Frontend Pages:**
  - `/app/store` ([`src/app/app/store/page.tsx`](src/app/app/store/page.tsx), [`store-dashboard.tsx`](src/app/app/store/store-dashboard.tsx)) — KPIs, Products & Categories manager, Orders list, Store Setup, Copy Link & Open Live Store. Added **Store** entry in sidebar ([`src/components/app-shell/nav.ts`](src/components/app-shell/nav.ts)) and label in [`messages/en.json`](messages/en.json).
  - `/store/[slug]` ([`src/app/store/[slug]/page.tsx`](src/app/store/[slug]/page.tsx), [`storefront.tsx`](src/app/store/[slug]/storefront.tsx)) — public mobile-first storefront. The page is rendered per request; its data is cached for 30 seconds ([`src/lib/store/public.ts`](src/lib/store/public.ts)) and refreshed at once after a dashboard change.

### C. UI / UX Craft Upgrade (Zero AI-Slop, Design System Lock)
Applied `ui-consistency` + `ui-ux-pro-max` rules across the app:
- **Typography Lock:** Loaded **`Plus Jakarta Sans`** (`400–800`) via `next/font/google` in [`src/app/layout.tsx`](src/app/layout.tsx); enforced `>= 11px` minimum label size and `tabular-nums` for `₹` prices and KPIs.
- **Color & Surface Tokens ([`src/app/globals.css`](src/app/globals.css)):** Crisp slate canvas (`#0F172A`-family ink), WhatsApp-trust Emerald primary, calibrated 5-color chart tokens, `0.75rem` radius.
- **Customer Storefront Polish:** `aspect-[4/5]` e-commerce cards with hover zoom, full-width Add buttons on mobile, variant chips, sticky WhatsApp cart bar, and trust footer strip.
- **SaaS Landing Page Redesign ([`src/app/page.tsx`](src/app/page.tsx)):** Sticky glass navbar, split hero with realistic Sharma Shoes live phone mockup, shopkeeper categories strip, 6-feature grid (highlighting `NEW: Mini Digital Store`), 3-step How It Works, dynamic `Most Popular` pricing cards, bottom CTA, and clean footer.

### D. Real End-to-End Test Results
- **Production Build:** `98 / 98` routes compiled, TypeScript passed, **0 errors**.
- **Demo Store Live Flow:**
  - `POST /api/auth/login` → `200 OK`
  - `PUT /api/store` → `200 OK` (`sharma-shoes`)
  - `POST /api/store/categories` → `201 OK` (`Sneakers`)
  - `POST /api/store/products` × 2 → `201 OK` (`Air Max Black Runner` ₹1,299 / `Classic White Sneakers` ₹999, UK variants)
  - `POST /api/public/store/sharma-shoes/order` → `201 OK` (`Order #1`, `₹2,298`, WhatsApp URL + CRM Contact auto-saved)
  - `GET /` → `200 OK`
  - `GET /app/store` → `200 OK`
  - `GET /store/sharma-shoes` → `200 OK` (`276 ms`)
- **Mobile Responsiveness:** Verified in [`app-shell.tsx`](src/components/app-shell/app-shell.tsx) (hamburger slide-over drawer, `100dvh`), [`inbox.tsx`](src/app/app/inbox/inbox.tsx) (auto-hiding list on open chat), and [`storefront.tsx`](src/app/store/[slug]/storefront.tsx) (2-col mobile / 4-col desktop grid + sticky bottom cart).

---

## 5. Phased Roadmap

### Phase 1 (Month 1–2) — Store Module & First Paying Shops ✅ Core Complete
- [x] Multi-tenant CRM + Razorpay/Stripe billing base (`epifive/whatsapp-crm`)
- [x] Integrated Mini Digital Store (`/app/store`, `/store/[slug]`, WhatsApp checkout)
- [x] Redesigned SaaS Landing Page & UI Design System Lock
- [ ] Add `tenant_type` enum (`STORE | BOOKING | TRAVEL | JEWELRY`) on `Organization`
- [x] Direct image upload inside `/app/store` (local disk under `storage/`)
- [ ] Cloudinary / S3 for photos, needed on hosts without a permanent disk (e.g. Vercel)
- [ ] Auto-create a `Deal` card on the CRM Kanban (`New Order → Packed → Delivered`) on every store order
- [ ] Deploy app + PostgreSQL in the **same region** (e.g., both Mumbai or both Singapore) for `50–120 ms` latency
- [ ] Enable `npm run worker` (background process) for campaigns, reminders, and QR WhatsApp sessions

### Phase 2 (Month 3–4) — Booking Module (Parlors, Salons, Clinics)
- [ ] Study `dev-nikhilb/saloon-book-bot` and `mayuraggarwal7/Salon` / `Dev-GA-Arjun/Bookie` patterns
- [ ] Add `Service`, `BookingStaff`, `TimeSlot`, `Appointment` Prisma models
- [ ] Build `/app/booking` dashboard & public `/book/[slug]` slot picker
- [ ] Automated WhatsApp appointment confirmation & reminder jobs

### Phase 3 (Month 5–6) — Travel & Jewelry Modules
- [ ] **Travel Module:** Packages, destination/pax/date custom fields, quote generator PDF, follow-up pipeline
- [ ] **Jewelry Module:** Custom order tracker, karigar workflow stages, daily gold-rate broadcast template

---

## 6. Performance, Scale & Safety Notes

1. **Same-Region Deployment (`50–120 ms` Target):**
   - Local testing against a remote Singapore Neon DB incurs ~60–100 ms per DB round-trip. Hosting the Next.js server in the same cloud region as PostgreSQL cuts dynamic page loads from ~700 ms to ~50–120 ms.
2. **High-Traffic Storefronts:**
   - `/store/[slug]` keeps its data in the Next.js cache for 30 seconds, shielding PostgreSQL during viral WhatsApp/Instagram traffic spikes. Add CDN caching (Cloudflare) + read replicas when scaling to tens of thousands of daily shops.
3. **WhatsApp Connection Risk:**
   - **Official Meta Cloud API:** Recommended for all paying business numbers and bulk broadcast campaigns.
   - **QR Code (Baileys):** Unofficial WhatsApp Web client — keep warm-up pacing/limits on and warn customers never to spam unknown contacts.
4. **Security & Secrets:**
   - `.env` is strictly git-ignored — **never commit `DATABASE_URL`, `APP_KEY`, or payment gateway keys**.
   - Public checkout computes totals exclusively on the server from DB product prices.
   - Every authenticated route scopes queries by `orgId`.

---

## 7. Quick Local Setup (For Team / Fresh Clone)

```bash
git clone https://github.com/aiboys016-boop/multi-ten.git
cd multi-ten
npm install

# Configure .env (copy from .env.example and set DATABASE_URL, APP_KEY, APP_URL="http://localhost:3000")
npx prisma db push
npm run db:generate

# Optional: create platform admin & demo workspace
npm run create-admin -- --email admin@demo.test --name "Demo Admin" --password "<strong-password>"
npm run seed:demo -- --email admin@demo.test

# Fast production run
npm run build
npm start

# Second terminal (for campaigns, scheduled messages & QR connections)
npm run worker
```

Open:
- Landing Page: `http://localhost:3000/`
- CRM & Store Dashboard: `http://localhost:3000/app/store`
- Public Storefront: `http://localhost:3000/store/<your-shop-slug>`

---

## 8. Attribution & Licenses

- Core CRM SaaS Engine derived from [`epifive/whatsapp-crm`](https://github.com/epifive/whatsapp-crm) — **MIT License**.
- Mini Digital Storefront model inspired by [`saidMounaim/quickcart`](https://github.com/saidMounaim/quickcart).
- Vertical Booking research references: `dev-nikhilb/saloon-book-bot`, `mayuraggarwal7/Salon`, `Dev-GA-Arjun/Bookie`.
