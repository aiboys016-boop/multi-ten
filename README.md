# DigiDukaan

Lightweight multi-tenant local storefront platform with direct WhatsApp ordering, UPI QR payments, buyer coupons, 3-level nested categories, repeat-buyer retention actions, and a separate Super Admin console — built to run on **Cloudflare Workers Free + Neon PostgreSQL**.

Live preview: https://digidukaan.uniquedigit-hub.workers.dev/

## What's Inside

- **Buyer experience:** `/` (city storefront showcase), `/bazaar` & `/bazaar/[category]` (searchable directory), `/store/[slug]` (standalone shop/boutique storefront with variants, live stock, optional `+₹99` gift box & card upsell on INR stores, promo codes, and direct UPI QR).
- **Seller workspace (`/app`):** Dashboard readiness, Store (`Orders` with 1-tap `Packed` / `On the way` / `Ask review`, `Items` / `Services`, `Offers`, `Finance`, `Shop Setup`), `Customers` (derived from `StoreOrder` with 1-tap `Refill` / `Review` / `Offer`), and `Settings` (`Organization`, `Team`, `Billing`).
- **Super Admin (`/admin`):** Overview, Workspaces (suspend/plan/impersonate), Plans, Platform Coupons, Invoices, Settings.
- **SEO & AI discovery:** Dynamic `/robots.txt`, `/sitemap.xml`, `/llms.txt`, and JSON-LD metadata.
- **Zero-ban WhatsApp model:** Uses `wa.me` structured order links only — no unofficial WhatsApp Web/Baileys worker required.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, `next-intl` (EN/HI)
- **Hosting:** Cloudflare Workers via `@opennextjs/cloudflare` (static assets cached immutably via `public/_headers`)
- **Database:** Neon PostgreSQL (`-pooler` endpoint) via Prisma 7 + `@prisma/adapter-neon` (`PrismaNeon` WebSocket, one client per request/render)
- **Auth:** HS256 session cookies + Web Crypto `PBKDF2-SHA-256` (`100,000` iterations, tuned for Cloudflare Workers Free `10 ms` CPU budget)

## Local Development

```bash
npm install
cp .env.example .env.local   # fill DATABASE_URL (Neon -pooler), APP_KEY, APP_URL
npm run dev
```

For production preview on localhost:

```bash
npm run typecheck
npm test
npm run build
npx next start -H 127.0.0.1 -p 3001
```

> **Schema ownership:** All Prisma migrations are owned by the companion full-CRM repository (`main` branch). `prisma/schema.prisma` here mirrors the 18 live Neon tables — do not run `prisma migrate reset` from this project.

## Cloudflare Workers Deployment

Builds run on Cloudflare Linux CI (`Workers Builds`) watching the `cloudflare` branch:

- **Build command:** `npm run cf:build`
- **Deploy command:** `npx wrangler deploy`
- **Required secrets:** `DATABASE_URL`, `APP_KEY`, `APP_URL`
- **Optional secrets:** `RESEND_API_KEY` + `RESEND_FROM` (verification/reset emails), `CLOUDINARY_CLOUD_NAME` + `CLOUDINARY_UPLOAD_PRESET` (direct photo uploads; otherwise sellers paste Google Drive / HTTPS links)

## License & Attribution

MIT License — see [LICENSE](./LICENSE). Authentication, multi-tenant organization management, billing, and UI primitives are adapted from the MIT-licensed [`epifive/whatsapp-crm`](https://github.com/epifive/whatsapp-crm) project and stripped of CRM/worker dependencies for Cloudflare Workers.
