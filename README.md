# PropSaathi

**PropSaathi** is a modern real estate agent inventory, geospatial radius map search, and controlled property-sharing web application built with **React + TypeScript + Vite + Tailwind CSS**, **Leaflet (OpenStreetMap + Esri Satellite)**, **Node.js + Express + Zod**, and **Prisma**.

---

## Core & Futuristic Features

1. **Flagship Locality + Radius Map Search (`Hathoj + 2 km`)**
   - Select any center locality (e.g., **Hathoj**) or click directly on the map to drop a search center pin.
   - Choose a radius (`1 km`, `2 km`, `3 km`, `5 km`, `10 km`, `25 km` or custom slider) to render a live radius circle on the map and filter accessible listings via server-side bounding-box + Haversine distance (`<= radiusKm`).
   - Custom **gradient teardrop house pins** anchored at exact property coordinates with floating price + distance tags (`₹72 L • 0.5km`), synced with list cards, plus a **Map / Satellite** layer toggle (no API key required).
2. **Server-Enforced Visibility, Attribution & Revocation**
   - **Original Listing Agent (A)**: Views and edits full property specs plus an isolated **Private Details Vault** (owner name/phone, acquisition source, floor price, negotiation & internal notes).
   - **Receiving Agent (B)**: Views permitted details, retains original agent attribution, and saves a single deduplicated reference (`Add to my inventory`) with personal notes visible only to B.
   - **Customer Share Links (`/p/:token`)**: Follow the **B-as-contact rule** — customers see and contact **B** (WhatsApp, Call, or Visit Inquiry), while **A** and all private fields are stripped from API payloads, images, and WhatsApp OpenGraph previews.
   - **Cascading Revocation**: Revoking B's access disables B's saved reference, onward co-broker shares (`A → B → C`), and B's downstream customer links.
3. **Modern PropTech UI & AI Enhancements**
   - **Animated Geo-Radar Login**: Live Hathoj radar sweep, auto-cycling AI prompt ticker, architectural real-estate twilight artwork, standard email/password auth, **Google OAuth** (with local dev fallback), and 1-click demo broker switcher.
   - **AI Natural-Language Requirement Bar**: Type `"3 BHK near Hathoj within 2 km under 90L"` to automatically apply locality, radius, bedrooms, and budget filters on the map.
   - **Live Geo-Radius Analytics**: Match count, own-vs-network mix, average rate/sq ft, and price span inside the active radius.
   - **AI Listing Copy & WhatsApp Pitch Generator + Live QR Codes**: One-click share cards for customers and co-brokers.
   - **Customer Presentation Mode**: Hides private vaults, personal notes, and original-broker attribution on screen and at the API layer.
   - **Side-by-Side Comparison Drawer**, **Fixed Left Workspace Sidebar**, and **Light / Dark Theme**.
4. **Local Photo Storage & Permission-Checked Media Delivery**
   - Uploaded property images are stored locally under `server/uploads/properties/<propertyId>/` and served exclusively via `/api/media/:propertyId/:filename` after verifying agent or active share-link access.

---

## Project Structure

```text
propSaathi/
├── client/          # React + TypeScript + Vite + Tailwind CSS + Leaflet
├── server/          # Node.js + Express + TypeScript + Zod + Prisma
├── docs/            # Architecture & scalability blueprint
└── requirement/     # Original product handoff PDF & HTML prototype
```

---

## Quick Start (Local Development)

### 1. Install Dependencies
```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment & Initialize Local Database
Copy `server/.env.example` to `server/.env` (optional: add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for live Google OAuth), then generate, push, and seed:
```bash
cd server
npx prisma generate
npx prisma db push
npm run db:seed
cd ..
```

### 3. Run Both Backend & Frontend
```bash
npm run dev
```
- **Web App**: `http://localhost:5173`
- **Node.js API**: `http://localhost:4000`

### Demo Accounts (Also Available via 1-Click Demo Brokers)
- `raj@propsaathi.in` / `propsaathi123` (**Raj Mehta** — Mehta Realty Jaipur)
- `anita@propsaathi.in` / `propsaathi123` (**Anita Shah** — Shah Estates West)
- `vikram@propsaathi.in` / `propsaathi123` (**Vikram Rathore** — PinkCity Homes)

---

## Testing & Production Build
```bash
npm test      # Runs Vitest + Supertest acceptance & geo-radius test suite
npm run build # Compiles server TypeScript & client Vite production bundle
```

---

## Deploy Live on Vercel (via GitHub)

This repository includes [vercel.json](vercel.json), [api/index.mjs](api/index.mjs), and [scripts/vercel-build.mjs](scripts/vercel-build.mjs) so the Vite frontend and Express API deploy together as one Vercel project.

1. **Provision a PostgreSQL Database** *(Vercel serverless functions cannot persist local SQLite)*:
   - Create a free PostgreSQL database on [Neon](https://neon.tech), [Supabase](https://supabase.com), or Vercel Marketplace Postgres and copy its `postgresql://...` connection string.
2. **Import Repo on Vercel**:
   - Go to [vercel.com/new](https://vercel.com/new) and import `NagendraSutliya/propSaathi`.
   - Vercel automatically picks up `vercel.json` (`buildCommand: npm run vercel-build`, `outputDirectory: client/dist`).
3. **Set Environment Variables in Vercel Project Settings**:
   - `DATABASE_URL` = your `postgresql://...` connection string
   - `SESSION_SECRET` = a long random secret string
   - *(Optional)* `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` for live Google OAuth 2.0
4. **Deploy**:
   - During the build, `scripts/vercel-build.mjs` automatically switches Prisma to `postgresql`, runs `prisma db push`, seeds the Hathoj/Jaipur demo dataset if the database is empty, and builds both `server/` and `client/`.

---

## Switching Locally from SQLite to PostgreSQL 17
See [PropSaathi-Architecture-And-Tech-Plan.md](docs/PropSaathi-Architecture-And-Tech-Plan.md) for the full scalability plan. To connect your local PostgreSQL 17 instance:
1. Update `provider = "postgresql"` in `server/prisma/schema.prisma`.
2. Set `DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@127.0.0.1:5432/propsaathi?schema=public"` in `server/.env`.
3. Run `npx prisma db push && npm run db:seed` inside `server/`.
