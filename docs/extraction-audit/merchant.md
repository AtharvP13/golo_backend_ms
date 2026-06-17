# Merchant Extraction Audit

## Audit outcome

The current Merchant domain is **not extraction-ready**. 

While there are defined directory boundaries for `merchants`, `merchant-products`, and `merchant-dashboard`, the underlying database schemas, core services, and analytics flows are deeply coupled with other monolith modules (particularly `users`, `reviews`, `orders`, `ads`, `products`, and `vouchers`). Extracting it now would result in distributed transactions, database cross-joins over network boundaries, and severe API performance degradation.

---

## Executive summary

The next architectural priority must be **hardening the merchant boundary** in the monolith rather than a quick extraction.

Key findings:
1. **Shared Schema Ownership**: The primary `Merchant` schema is not owned by the `merchants` module; it is defined and registered inside the `users` module (`src/users/schemas/merchant.schema.ts`).
2. **Dashboard Query Sprawl**: The `merchant-dashboard` module queries 6 separate domain collections (`Ad`, `Order`, `Product`, `Review`, `User`, `Voucher`) directly in MongoDB using Mongoose aggregations. It possesses no data model of its own but spans the entire monolith's persistence layer.
3. **Bidirectional Monolith Coupling**: Modules like `vouchers`, `offers`, and `banners` import `MerchantSchema` directly to validate merchant existence or modify templates, while `UsersService` directly instantiates the `Merchant` profile during user registration.
4. **Auth & Role Coupling**: Endpoints rely entirely on monolith-local auth guards (`JwtAuthGuard`, `RolesGuard`) and user-role checks.

---

## Current merchant domain scope

### Primary merchant surface
The merchant domain functions across three sub-directories in `src/`:

1. **Merchant Profile & Location** (`src/merchants/`):
   - Exposes REST endpoints to update store locations, retrieve public merchant profiles, calculate nearby merchants (Haversine formula), and update notification settings.
   - Core files:
     - [merchants.controller.ts](file:///c:/place/nexa/GOLO_backen_new/src/merchants/merchants.controller.ts)
     - [merchants.service.ts](file:///c:/place/nexa/GOLO_backen_new/src/merchants/merchants.service.ts)
     - [merchants.module.ts](file:///c:/place/nexa/GOLO_backen_new/src/merchants/merchants.module.ts)
     - [merchant-event.publisher.ts](file:///c:/place/nexa/GOLO_backen_new/src/merchants/merchant-event.publisher.ts)

2. **Merchant Products Catalog** (`src/merchant-products/`):
   - Manages merchant inventory and product details (name, category, price, stock quantity, status).
   - Core files:
     - [merchant-products.controller.ts](file:///c:/place/nexa/GOLO_backen_new/src/merchant-products/merchant-products.controller.ts)
     - [merchant-products.service.ts](file:///c:/place/nexa/GOLO_backen_new/src/merchant-products/merchant-products.service.ts)
     - [merchant-products.module.ts](file:///c:/place/nexa/GOLO_backen_new/src/merchant-products/merchant-products.module.ts)
     - [merchant-product.schema.ts](file:///c:/place/nexa/GOLO_backen_new/src/merchant-products/schemas/merchant-product.schema.ts)

3. **Merchant Analytics Dashboard** (`src/merchant-dashboard/`):
   - Compiles real-time and historical merchant statistics including order volumes, revenues, review ratings, ad view trends, and customer device breakdowns.
   - Core files:
     - [merchant-dashboard.controller.ts](file:///c:/place/nexa/GOLO_backen_new/src/merchant-dashboard/merchant-dashboard.controller.ts)
     - [merchant-dashboard.service.ts](file:///c:/place/nexa/GOLO_backen_new/src/merchant-dashboard/merchant-dashboard.service.ts)
     - [merchant-dashboard.kafka.controller.ts](file:///c:/place/nexa/GOLO_backen_new/src/merchant-dashboard/merchant-dashboard.kafka.controller.ts)

---

## Collections and data ownership

The merchant domain is structurally divided between two database ownership layers:

1. **`merchants`** (Defined under `src/users/schemas/merchant.schema.ts`):
   - Stores identity metadata, shop/profile photo paths, contact numbers, notification preferences, categories, coordinates, and template structures.
   - *Dependency Assessment*: High coupling. Registered under `UsersModule`, meaning the users module owns its persistence lifetime.

2. **`merchant_products`** (Defined under `src/merchant-products/schemas/merchant-product.schema.ts`):
   - Stores inventory listings tied to a `merchantId`.
   - *Dependency Assessment*: Low coupling. Represents a clean database partition and is highly extractable.

3. **`pending_merchant_locations`** (Defined under `src/users/schemas/pending-merchant-location.schema.ts`):
   - Stores coordinates for merchants who submit locations before complete profile registration.
   - *Dependency Assessment*: Medium coupling. Owned by `UsersModule` and syncs coordinates directly into `merchantModel` on onboarding.

---

## Dependency findings

### 1. Hard Mongoose schema cross-imports
The merchants module registers the following schemas from external modules:
- `UserSchema` (from `users`)
- `ReviewSchema` (from `reviews`)

`MerchantsService` runs direct database joins and aggregations on these collections:
- Feeds user profile data (`userModel.findById(merchantId)`) to public merchant records.
- Performs MongoDB aggregations on the `Review` collection to get average ratings and review counts for merchant profiles.

### 2. Onboarding coupling in UsersService
The monolith's `UsersService` directly injects the `merchantModel` and handles registration flows. It automatically instantiates a `Merchant` document when a user register with the role of a merchant.

### 3. Downstream consumer schema imports
Several business services directly query the `Merchant` collection using database imports:
- **`OffersService`**: Fetches templates and updates templates (`offerTemplate`) directly in the `Merchant` schema.
- **`BannersService`**: Verifies merchant profile validity and reads merchant profile lists.
- **`VouchersService`**: Asserts merchant validity during voucher claims, verifies voucher owners, and aggregates product listings.

---

## Hidden couplings to watch

The main hidden couplings that must be resolved before extraction are:

1. **UsersService -> pendingLocationModel**:
   - `syncPendingMerchantLocation` couples the user onboarding process to the location storage model.
2. **Merchant -> Users (merchantLoyaltyPoints)**:
   - Loyalty points leaderboards are generated by querying the `User` collection for fields matching `merchantLoyaltyPoints.<merchantId>`. This dynamically maps merchant-specific balances on user profile models.
3. **OffersService -> Merchant (offerTemplate)**:
   - Offers are directly linked to template settings stored in the merchant document, meaning a change in offer template structures directly affects the merchant persistence model.

---

## Contracts and shared merchant types

### Existing shared contracts
The repository has a shared contract layer under `libs/contracts/`, but it is not currently used by the merchant controllers or services.
- `UpdateStoreLocationDto` is imported directly from the monolith's users folder (`src/users/dto/update-store-location.dto.ts`).
- Local DTOs are defined in `src/merchants/dto/` and `src/merchant-products/dto/`.

### Adoption blocker
Extracting a merchant service requires removing all imports referencing `src/users/dto/` or other monolith-specific directories, migrating them into `libs/contracts` (e.g., `libs/contracts/merchant/` and `libs/contracts/product/`), and updating the monolith to consume them.

---

## Events and messaging contracts

The merchant domain publishes and consumes the following Kafka topics:

### Emitted Events:
- `merchant.profile.updated`: Published when a merchant profile (store name, categories, etc.) changes.
- `merchant.location.updated`: Published when store coordinates or addresses are modified.
- `merchant.product.created`: Emitted when new inventory is registered.
- `merchant.product.deleted`: Emitted when inventory is deleted.
- `merchant.dashboard.summary.generated`: Emitted when dashboard summaries are compiled.

### Consumed Messages:
- `merchant.dashboard.summary`: Triggers generation of analytical reports for a merchant.

These topics act as a temporary async messaging boundary, but the payload schemas are not codified under `libs/events/` and lack validation contracts.

---

## Dashboard and analytical aggregation coupling

The `MerchantDashboardService` is the single biggest blocker to extraction. It acts as an orchestrator that pulls from 6 different collections using direct database lookups:
- `Ad` schema (to retrieve view counts and device breakdowns).
- `Order` schema (to compile revenue, sales volume, and customer retention metrics).
- `Product` schema (to select top-performing items).
- `Review` schema (to list latest reviews).
- `User` schema (to fetch client names and loyalty leaderboard points).
- `Voucher` schema (to generate redemption trends).

If the merchant service were split today, this dashboard service would either:
1. Cause **"distributed query syndrome"** (making 6 separate HTTP calls to other services to load one screen).
2. Maintain direct database connection sharing, defeating the purpose of database isolation.

---

## Readiness score

Overall Merchant extraction readiness: **4/10**

Breakdown:
- **Domain ownership**: 4/10 (Merchant schema resides in the Users domain).
- **Dependency isolation**: 3/10 (Extremely high database query coupling, especially in the Dashboard and onboarding flows).
- **Contract clarity**: 4/10 (DTOs are cross-imported from the Users module).
- **Event boundary clarity**: 5/10 (Kafka topics are active, but event contracts are not formalized under `libs/`).
- **Operational independence**: 4/10 (Cannot start without user and review schemas loaded).

---

## Recommended next actions before any Merchant Service creation

1. **Refactor the Merchant Dashboard**:
   - Transition the dashboard away from direct cross-collection queries.
   - **Alternative A (Recommended - CQRS)**: Build local read models inside the dashboard schema that subscribe to Kafka events (e.g., `order.status.updated`, `review.status.updated`, `ad.viewed`). The dashboard reads only its own tables.
   - **Alternative B (API Composition)**: Outsource the query aggregation to an API Gateway that makes concurrent calls to independent microservices.
2. **Relocate the Merchant Schema**:
   - Move the `Merchant` schema out of `src/users/schemas/` and place it directly in the `merchants` module.
3. **Decouple the Registration Flow**:
   - Modify `UsersService` to emit a `user.registered` event containing role details. The Merchants module should consume this event to initialize the merchant profile asynchronously.
4. **Replace Cross-Imports**:
   - Move `UpdateStoreLocationDto` and related schemas to the shared contracts library (`libs/contracts/`) and reference them uniformly.
5. **Decouple Downstream Services**:
   - Rewrite `vouchers`, `offers`, and `banners` modules to communicate with merchants via service-level interfaces or APIs rather than direct model access.
