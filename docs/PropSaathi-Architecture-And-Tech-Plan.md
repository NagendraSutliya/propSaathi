# PropSaathi — Architecture, Tech Stack & Product Blueprint

> **Document Purpose**: Reference blueprint capturing the confirmed product requirements, flagship geospatial radius search design, agreed tech stack, security/visibility model, futuristic UI features, and future scalability playbook before implementation begins.  
> **Source Brief**: `requirement/PropSaathi-Developer-Handoff.pdf` & `requirement/PropSaathi-UI.html`  
> **Platform Delivery Order**: 1. Web App (first) → 2. Android App → 3. iOS App

---

## 1. Product Vision & Core Problem

PropSaathi replaces scattered broker notebooks and fragmented WhatsApp messages (separate texts, photos, and location pins) with a **single maintained property record** that supports:
- Private agent inventory management (with owner/negotiation details locked from other brokers and customers).
- Fast requirement matching on an interactive **map + synced list** using **locality-centered radius filtering**.
- Controlled broker-to-broker sharing (`Agent A → Agent B`) with non-duplicating reference saves and original-agent attribution.
- Frictionless customer sharing (`Agent B → Customer`) via mobile-friendly links and WhatsApp where **Agent B remains the displayed contact** and **Agent A remains hidden from the customer**.

---

## 2. Flagship Feature: Locality + Radius Map Search

### User Workflow Example (`Hathoj + 2 km`)
1. Agent selects or searches a center locality (e.g., **Hathoj, Jaipur**) or drops a pin directly on the map.
2. Agent picks a search radius via quick chips (`1 km`, `2 km`, `3 km`, `5 km`, `10 km`) or a custom slider (`0.5 km – 30 km`), plus requirement filters:
   - Listing Type (`For Sale` / `For Rent`)
   - Property Type (`Apartment`, `Villa`, `Independent House`, `Plot/Land`, `Commercial`, `Studio`)
   - Bedrooms (`1–5+ BHK`)
   - Budget Range (`₹` / Lakhs / Crores)
   - Area (`sq ft` / `sq yd` / `sq m`)
   - Availability (`Available` by default; `Sold`, `Rented`, `Withdrawn` excluded unless explicitly included)
   - Source (`All Accessible`, `My Listings`, `From My Network`)
3. The backend runs a geospatial query centered on **Hathoj `(lat, lng)`** with **Haversine / PostGIS distance `<= 2 km`** combined with all active filters.
4. The frontend centers the interactive map on **Hathoj**, draws a crisp translucent **2 km radius circle**, auto-fits bounds, and renders **only** matching accessible properties inside that circle as interactive price-pill markers (`₹92 L`, `₹48 L`) alongside a synced property list showing distance badges (e.g., `1.2 km from Hathoj`).

---

## 3. Agreed Technology Stack

| Layer | Chosen Technology | Key Rationale |
| :--- | :--- | :--- |
| **Frontend** | **React.js + TypeScript + Vite + Tailwind CSS** | Fast SPA experience, clean component isolation, mobile-responsive modern UI. |
| **Interactive Maps** | **Leaflet + OpenStreetMap / CartoDB** | Free, zero API key barrier for MVP; supports custom price-pill `divIcon` markers, radius `L.circle`, and pin-drop pickers. Configurable tile URL for production scaling. |
| **Backend & APIs** | **Node.js (Express or Fastify) + TypeScript + Zod** | Clean REST API ready to serve Web today and Android/iOS apps tomorrow; strict server-side enforcement of field visibility. |
| **Database & ORM** | **PostgreSQL + Prisma ORM** | Strong relational integrity for `A → B → Customer` attribution and cascading revocations, plus native geospatial indexing and seamless PostGIS upgrade path. |
| **File Storage** | **`StorageProvider` abstraction** (Local `/uploads` in dev → **S3 / Cloudflare R2 + CDN** in prod) | Avoids storing blobs in PostgreSQL; enables zero-refactor migration to cloud object storage. |
| **WhatsApp Link Previews** | **Node.js OpenGraph HTML responder** for `/p/:token` | Detects social/WhatsApp link crawlers and returns server-rendered permitted OG tags (`og:title`, `og:image`, `og:description`) without leaking private details or Agent A's identity. |

---

## 4. Proposed Repository Structure

```text
propSaathi/
├── client/                  # React + TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/      # MapView (Leaflet), PropertyCard, ShareModal, AISearchBar, etc.
│   │   ├── pages/           # Inventory, MapExplorer, SharedWithMe, AddEditProperty, PropertyDetail, PublicCustomerProfile
│   │   ├── hooks/           # Auth, filters, geospatial state
│   │   ├── lib/             # API client, currency/distance formatters, NL filter parser
│   │   └── types/           # Shared TypeScript DTOs
├── server/                  # Node.js + TypeScript REST API
│   ├── src/
│   │   ├── routes/          # auth, properties, map/geo, shares, public, uploads
│   │   ├── services/        # visibility.ts (server DTO stripping), geo.ts, sharing.ts, revocation.ts
│   │   ├── middleware/      # auth guard, role/permission checks, Zod validation
│   │   └── storage/         # LocalStorageProvider & S3/R2StorageProvider
│   └── prisma/
│       ├── schema.prisma    # PostgreSQL schema
│       └── seed.ts          # Hathoj & Jaipur multi-agent sample dataset
├── docs/                    # Architecture & planning docs
└── requirement/             # Original PDF brief & HTML prototype
```

---

## 5. Data Model & Visibility Rules

### Core Entities
1. **`Agent`**: Account credentials, name, phone, WhatsApp number, agency name, city, initials.
2. **`Property`**: Public/permitted property attributes (`title`, `description`, `listingType`, `propertyType`, `priceInr`, `areaSqFt`, `areaUnit`, `bedrooms`, `bathrooms`, `furnishing`, `amenities`, `locality`, `city`, `addressLine`, `latitude`, `longitude`, `locationPrivacy`, `availability`, `allowOnwardShare`, `photos`).
3. **`PropertyPrivateDetails`** *(isolated 1:1 table)*: `ownerName`, `ownerPhone`, `acquisitionSource`, `negotiationNotes`, `internalNotes`, `minAcceptableInr`.
4. **`AgentShare`**: Tracks `propertyId`, `fromAgentId`, `toAgentId`, `parentShareId` (for `A → B → C` chain), `inviteToken`, `status` (`ACTIVE | REVOKED`).
5. **`SavedInventory`**: Deduplicated reference table (`UNIQUE(agentId, propertyId)`) linking Agent B to A's property + B's private `personalNotes`.
6. **`CustomerShareLink`**: Tracked share link (`token`, `propertyId`, `sharingAgentId`, `viaAgentShareId`, `customerName`, `customNote`, `status`, `viewCount`).
7. **`CustomerInquiry`**: Customer callback/visit requests routed strictly to `sharingAgentId` (Agent B).

### Server-Enforced Visibility Matrix

> **Security Rule**: Visibility is enforced at API serialization time (`server/src/services/visibility.ts`) across list endpoints, map marker endpoints, photo access, OG link previews, and detail requests—never merely hidden in React components.

| Field / Capability | Original Agent (`A`) | Receiving Agent (`B`, Active Access) | Customer (`/p/:token`) | Presentation Mode (On A/B's Screen) |
| :--- | :--- | :--- | :--- | :--- |
| Property details & photos | View & Edit | View (live-synced from A) | View when active | View (safe) |
| Location pin & address | Exact | Exact or Approximate (per A's `locationPrivacy`) | Exact or Approximate (per A's `locationPrivacy`) | Matches customer rules |
| Original listing agent (`A`) | View (self) | View attribution | **Hidden** when B shares A's listing | **Hidden** |
| Owner contacts & A's private notes | View & Edit | **No access (stripped)** | **No access (stripped)** | **Hidden / Locked** |
| Receiving agent (`B`) personal notes | No access | View & Edit own notes | **No access (stripped)** | **Hidden / Locked** |
| Displayed customer contact | A | B (if B shares) | **B** (sole contact) | Current presenting agent |

### Sharing & Lifecycle Rules
- **Non-duplicating reference save**: Saving a shared property adds one reference row in `SavedInventory` pointing to A's `Property`. Updates by A to price, photos, or availability automatically reflect in B's inventory and active customer links.
- **Independent removal**: Removing a shared listing from B's inventory deletes only B's `SavedInventory` reference, never A's property.
- **Cascading revocation**: When A revokes B's `AgentShare`, B's saved reference loses access and B's downstream `CustomerShareLink` tokens (and onward `C` shares) linked via `viaAgentShareId` are invalidated cleanly—displaying a privacy-safe "Listing unavailable / link expired" status without exposing private data.
- **Availability defaults**: `SOLD`, `RENTED`, and `WITHDRAWN` properties remain clearly labeled and are excluded from active inventory/map search by default unless toggled.

---

## 6. Core API Design (REST)

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` (+ dev-only quick agent switcher for testing A/B/C flows).
- **Properties & Geo-Radius Search**:
  - `GET /api/properties?centerLat=...&centerLng=...&radiusKm=2&locality=Hathoj&listingType=SALE&propertyType=...&bedrooms=...&minPrice=...&maxPrice=...&availability=AVAILABLE&source=all|own|network&presentationMode=false`
  - `POST /api/properties` (creates `Property` + `PropertyPrivateDetails`)
  - `GET /api/properties/:id` (role-scoped DTO)
  - `PATCH /api/properties/:id` (original agent only)
  - `DELETE /api/properties/:id` (original agent only)
- **Localities / Geocoding**:
  - `GET /api/localities?q=hathoj` (instant Jaipur/India locality coordinates + Nominatim fallback)
- **Agent Sharing & Inventory References**:
  - `POST /api/shares/agent` (share directly with colleague or generate `/invite/:token`)
  - `GET /api/shares/received` (incoming network shares)
  - `POST /api/properties/:id/save` (idempotent save to `SavedInventory`)
  - `DELETE /api/properties/:id/save` (remove from B's inventory)
  - `PATCH /api/properties/:id/notes` (update B's personal notes)
  - `POST /api/shares/:shareId/revoke` (cascading revocation)
- **Customer Sharing & Public Profiles**:
  - `POST /api/shares/customer` (create tracked `/p/:token` link with B as contact)
  - `POST /api/shares/customer/:id/revoke`
  - `GET /api/public/:token` (unauthenticated customer DTO; increments view count)
  - `POST /api/public/:token/inquire` (routes lead to sharing agent B)
  - `GET /p/:token` (crawler-aware OpenGraph HTML or SPA entry)
- **Uploads**:
  - `POST /api/uploads` (multi-image upload via `StorageProvider`)

---

## 7. Modern UI & Futuristic Features Plan

1. **Modern Architectural UI**:
   - Crisp Emerald-Teal & Slate light/dark adaptive theme, glassmorphic floating map controls, smooth micro-animations, and responsive mobile drawers.
2. **AI Natural-Language Requirement Bar**:
   - Example: `"3 BHK near Hathoj within 2 km under 90L"` → instantly parses `locality = Hathoj`, `radiusKm = 2`, `bedrooms = 3`, `maxPrice = 9000000`, pans the map, draws the 2 km circle, and filters pins.
3. **Live Geo-Radius Analytics Strip**:
   - Inside the active map radius (e.g., 2 km around Hathoj), display matching count, average price per sq ft, price spread, and own-vs-network breakdown.
4. **AI Description & WhatsApp Pitch Generator**:
   - Generates structured property descriptions during listing creation and ready-to-send formatted WhatsApp pitches (tailored for customers vs. fellow brokers).
5. **Customer Presentation Mode**:
   - One-click header toggle that locks out private owner vaults, personal notes, and original-broker attribution across the list, map pins, and property detail views—backed by server-side `presentationMode=true` filtering.
6. **Smart Sharing Hub (QR + WhatsApp + Link Analytics)**:
   - Instant downloadable QR code per share link, one-click `wa.me` share flow, copyable link, view counts, and customer inquiry notifications.
7. **Side-by-Side Property Comparison Drawer**:
   - Select 2–3 properties from the map or list to compare price, area, ₹/sq ft, bedrooms, amenities, and distance from the target locality.

---

## 8. Future Scalability Playbook (100k–1M+ Listings)

| Potential Bottleneck | Mitigation Built Now | Production Upgrade Path |
| :--- | :--- | :--- |
| **1. Geospatial Radius Queries** | Indexed `(latitude, longitude)` bounding-box pre-filter in PostgreSQL before Haversine calculation + pagination. | Enable **PostGIS** (`GEOGRAPHY(Point, 4326)` + `GIST` index + `ST_DWithin`) for `< 10 ms` radius queries across millions of listings. |
| **2. Map Pin Overload (Browser)** | Server result limits + clean lightweight `divIcon` price pills. | Add **Supercluster** / server-side grid clustering at low zoom levels, or swap `MapView` to **MapLibre GL** (WebGL). |
| **3. Free OSM Tile Rate Limits** | Tile layer URL abstracted via environment config (`VITE_MAP_TILE_URL`). | Switch via `.env` to **MapTiler, Carto, Stadia, or self-hosted Protomaps (PMTiles on R2)** with zero code rewrite. |
| **4. Photo Storage & Bandwidth** | `StorageProvider` interface storing only URLs in PostgreSQL. | Swap local disk adapter to **Cloudflare R2 / AWS S3 + CDN** with WebP thumbnails. |
| **5. Share Chain & Public Link Reads** | Indexed foreign keys and direct `viaAgentShareId` lookup (O(1) revocation check). | Add **Redis caching** for hot `/api/public/:token` responses with instant cache invalidation on update/revocation. |
| **6. Heavy Background Tasks** | Stateless Node.js API design. | Run multiple Node instances behind load balancer + offload image processing / bulk imports / alerts to **BullMQ + Redis** workers. |

---

## 9. Phased Implementation Plan & Acceptance Checklist

### Phase 1: Foundation & Database
- Initialize `client/` (React + Vite + Tailwind + Leaflet) and `server/` (Node.js + Express/Fastify + Prisma + PostgreSQL).
- Implement schema, migrations, and realistic Jaipur/Hathoj seed data (listings at `0.5 km`, `1.2 km`, `1.8 km`, `3.5 km`, `7 km` from Hathoj across Agents A, B, and C to verify radius boundary filtering).

### Phase 2: Backend Security, Geo-Search & Sharing APIs
- Implement auth, `StorageProvider`, geospatial bounding-box + Haversine filter, server-enforced visibility DTOs, `A → B` saving, `B → Customer` links, cascading revocation, and crawler OG preview route.

### Phase 3: Frontend Map Explorer, Inventory & Workflows
- Build `MapView` (Hathoj center + live radius circle + price pins + click-to-set-center), `Inventory`, `SharedWithMe`, `AddEditProperty` (pin picker + photo upload + private vault), `PropertyDetail`, `SharesHub`, and public `CustomerPropertyProfile`.

### Phase 4: Futuristic Enhancements & Automated Verification
- Add AI Natural-Language Filter Bar, Geo-Radius Analytics, AI Pitch Generator, Customer Presentation Mode, QR Codes, and Property Compare.
- Verify all **10 Acceptance Scenarios**:
  1. A creates a property without sharing → invisible to other agents.
  2. A shares property with B → B sees permitted profile + `Add to my inventory`.
  3. B saves property → appears once in B's inventory & map results with A retained as source.
  4. B attempts to fetch A's private fields via UI or direct API → denied/stripped.
  5. B shares A's property with customer → customer sees & contacts B; A stays hidden from customer & preserved internally.
  6. Customer forwards link → new viewer gets only customer permissions.
  7. Agent applies locality (`Hathoj`) + radius (`2 km`) + budget/type filters → map & list display identical matching properties inside the 2 km ring.
  8. A updates property price/photos/availability → saved references & active profiles reflect updates.
  9. A revokes B's access → B's reference and downstream customer links are disabled per policy.
  10. Presentation Mode enabled → private vault, personal notes, and original-agent badges hidden on screen and API responses.
