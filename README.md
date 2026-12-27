# ZappMart API: Multi-Vendor Marketplace Server

![Node.js](https://img.shields.io/badge/Node.js-22+-339933)
![Express](https://img.shields.io/badge/Express-5-000000)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1)
![Redis](https://img.shields.io/badge/Redis-6+-DC382D)

> REST API for a multi-vendor marketplace in Bangladesh: one checkout across many sellers, prices in BDT, and payment by cash on delivery, SSLCommerz or bKash.

**Live API:** https://zappmart-multi-vendor-server.vercel.app · **Web app:** [MultiVendor-Marketplace-frontend](https://github.com/shafayat783593/MultiVendor-Marketplace-frontend) ([live](https://zappmart-multi-vendor.vercel.app))

## Features

| Role | What they can do |
|------|------------------|
| **Guest** | Browse products, categories and sellers; read reviews; ask the AI shop assistant |
| **Customer** | Cart, buy now, checkout, pay, track and cancel orders, request returns, review delivered products, apply to sell |
| **Vendor** | Manage products, inventory, suppliers, seller orders, shipments and returns; sales analytics |
| **Admin** | Approve vendors, manage categories and customers, moderate products and returns, edit storefront content and contact details, marketplace analytics |
| **Super admin** | Everything an admin can do, plus manage admin accounts |

## How it works

```mermaid
flowchart LR
    Web[Next.js web app] -->|REST + cookies| API[Express API]
    API --> DB[(PostgreSQL<br/>via Prisma)]
    API --> Redis[(Redis<br/>revoked tokens)]
    API --> Pay[SSLCommerz / bKash]
    API --> AI[OpenRouter<br/>chat and embeddings]
    AI -.product index.-> Vector[(LanceDB)]
```

- **One order, many sellers.** Checkout splits an order into one seller order per vendor, each with its own delivery fee, status history and shipment.
- **No overselling.** Stock is reserved inside the checkout transaction, and a database check constraint rejects reservations above physical stock.
- **Server-side prices.** Prices and seller grouping are read from the database, never from the request.
- **Idempotent payment callbacks.** Redirect and IPN can both arrive; an order is marked paid once. Money received for a closed order is written to the audit log as `PAYMENT_NEEDS_REFUND`.
- **Role checks.** Products, inventory, seller orders, suppliers, shipments and returns are limited to the vendor who owns them, and vendors can change data only once approved. Suspended accounts are refused on every protected route.
- **AI assistant.** Answers from live product data (vector search, with a database fallback) and is rate limited.

### Business rules

| Rule | Value |
|------|-------|
| Delivery fee, per seller | ৳60 in Dhaka and Chattogram, ৳120 elsewhere |
| Online payment window | 30 minutes, then the stock is released |
| Return window | 7 days after delivery |

The fees and windows live in [`src/app/config/constants.ts`](src/app/config/constants.ts).

## Tech stack

Express 5, TypeScript, Prisma 7 with PostgreSQL, Redis, Zod, JWT, Cloudinary, LangChain with OpenRouter and LanceDB, Vitest, Biome, tsdown.

## Getting started

**You need:** Node.js 22+, PostgreSQL and Redis.

```bash
git clone https://github.com/shafayat783593/MultiVendor-Marketplace-server.git
cd MultiVendor-Marketplace-server
npm install
cp .env.example .env
```

In `.env`, set the values below. `.env.example` uses port 5000, but the web app expects **4000**.

```env
PORT=4000
BACKEND_URL=http://localhost:4000
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/marketplace"
JWT_ACCESS_SECRET=<random string, 32+ characters>
JWT_REFRESH_SECRET=<another random string>
```

Then create the tables, load the sample data and start the server:

```bash
npx prisma migrate deploy
npm run db:seed
npm run dev
```

The API is now at `http://localhost:4000/api/v1`, with a health check at `/health`. Sample accounts for local use are listed in [API_CONTRACT.md](API_CONTRACT.md). Never seed them into a public database.

### Environment variables

| Group | Variables | Needed |
|-------|-----------|--------|
| Core | `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Yes |
| Server | `PORT`, `FRONTEND_URL`, `BACKEND_URL`, `REDIS_URL`, `REDIS_PASSWORD`, `COOKIE_*` | In production |
| SSLCommerz | `PAYMENT_GATEWAY_URL`, `PAYMENT_STORE_ID`, `PAYMENT_STORE_PASSWORD` | For card and mobile banking |
| bKash | `BKASH_*` | For bKash |
| AI assistant | `OPENROUTER_*` | For chat and review summaries |
| Uploads | `CLOUDINARY_*` | For file uploads |

A payment method that is not configured is hidden at checkout. Cash on delivery always works.

## Scripts

| Command | Does |
|---------|------|
| `npm run dev` | Start with reload |
| `npm run build` / `npm start` | Build to `dist/` and run it |
| `npm run db:migrate` | Create and apply a migration |
| `npm run db:seed` | Load sample data |
| `npm run db:studio` | Browse the database |
| `npm test` | Run the tests |

## Testing

The tests call a running server and **create real records**, so point them at a throwaway database. Without `TEST_API_URL` they are skipped.

```bash
TEST_API_URL=http://localhost:4000/api/v1 npm test
```

They cover access control, sessions, vendor approval, payment expiry and one full marketplace scenario.

## API

All routes are under `/api/v1`: `auth`, `users`, `sellers`, `suppliers`, `categories`, `products`, `inventory`, `stock-movements`, `cart`, `orders`, `seller-orders`, `order-items`, `payments`, `gateway`, `shipments`, `return-requests`, `webhook-events`, `audit-logs`, `analytics`, `storefront`, `uploads` and `ai`.

Login sets `accessToken` and `refreshToken` cookies; a `Bearer` header also works. Request and response examples are in [API_CONTRACT.md](API_CONTRACT.md).

## Project structure

```
prisma/          schema, migrations, seed
src/
  app.ts         middleware and route mounting
  server.ts      startup
  app/
    module/      one folder per feature: route, controller, service, validation
    middleware/  auth, ownership, validation, errors
    lib/         Prisma and Redis clients
    config/      environment and business constants
tests/           API tests
```

## Deployment

Deployed on Vercel with [`vercel.json`](vercel.json). There is no long-running process there, so unpaid online orders are not expired on a timer: an admin calls `POST /api/v1/payments/expire-pending`, or a scheduler does it.

## Contributing

Branch from `dev`, and open a pull request back into `dev`.
