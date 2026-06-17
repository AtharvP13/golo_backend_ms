# Merchant Domain Hardening Plan

## Goal

This plan documents the specific steps required to decouple the Merchant domain within the monolith before any separate microservice is created. By resolving schema ownership, formalizing event boundaries, and detailing dashboard query refactoring, we prepare the codebase for a seamless migration.

---

## 1. Schema Relocation (Completed)

The `Merchant` Mongoose schema has been successfully moved:
- **Old Path**: `src/users/schemas/merchant.schema.ts`
- **New Path**: `src/merchants/schemas/merchant.schema.ts`
- **Actions taken**: All TS files and build artifacts (`.js`, `.js.map`, `.d.ts`) were deleted from the legacy location. All monolith imports were updated to ensure clean imports from `src/merchants/schemas/merchant.schema`.

---

## 2. Dashboard Dependency Mapping

The `MerchantDashboardService` is highly coupled, acting as a cross-database query engine that reads from 6 external domains directly. Below is the mapping of these dependencies:

| Domain Collection | Data Accessed | Read/Write Role | Hardening Strategy (Target Architecture) |
| --- | --- | --- | --- |
| **Ads** (`ads`) | View counts, platform metadata, region/city information. | **Read-Only / Aggregation** | **Event-driven CQRS**: Subscribe to `ad.viewed` and update platform/regional metrics on a local `merchant_analytics` collection inside the Merchant database. |
| **Orders** (`orders`) | Order amounts, statuses (`COMPLETED`, `ACCEPTED`), timestamps, unique customer IDs. | **Read-Only / Aggregation** | **Event-driven CQRS**: Subscribe to `order.status.updated` to compute revenue, order trends, and repeat customer ratios locally. |
| **Reviews** (`reviews`) | Review text, star ratings, submission timestamps. | **Read-Only / Aggregation** | **Event-driven CQRS**: Subscribe to `review.published` and calculate average rating trends locally. |
| **Products** (`products`) | Product name, category, purchase/view counts. | **Read-Only / Aggregation** | **Event-driven CQRS**: Subscribe to `product.purchased` / `product.viewed` to maintain a local top-products table. |
| **Vouchers** (`vouchers`) | Voucher redemption statuses and timestamps. | **Read-Only / Aggregation** | **Event-driven CQRS**: Subscribe to `voucher.redeemed` to build daily redemption trend tables locally. |
| **Users** (`users`) | Customer names, emails, and merchant loyalty points balance. | **Read-Only / Ownership** | **API Composition**: Query client details via the Auth/Users Service over REST or Kafka query-response when compiling leaderboards. |

---

## 3. Core Hardening Action Items

### Step A: Event-Driven Dashboard Refactoring (CQRS)
To completely decouple the Dashboard from other collections:
1. Define a `MerchantAnalytics` or `MerchantDashboardReadModel` schema owned solely by the Merchant domain.
2. Implement Kafka event handlers in `MerchantDashboardKafkaController` that listen to:
   - `order.status.updated`
   - `review.status.updated`
   - `ad.viewed`
   - `voucher.redeemed`
3. Update the local read model database with incremental metrics. 
4. Rewrite `MerchantDashboardService` to query only the local read model schema, removing direct imports of `Ad`, `Order`, `Review`, `Product`, and `Voucher` schemas.

### Step B: Onboarding Separation
- **Current State**: `UsersService` imports `Merchant` and instantiates a merchant profile directly during registration.
- **Hardened State**: `UsersService` publishes `user.registered.v1` with role details. The Merchant module listens to this event in the background and calls a local helper to create the `Merchant` profile asynchronously.

### Step C: Decouple Downstream Consumers
- **Current State**: `vouchers`, `offers`, and `banners` modules import `MerchantSchema` to validate profile status or edit the `offerTemplate` field.
- **Hardened State**: Define a `MerchantClient` interface under `libs/contracts/` or communicate via a local NestJS injection token. Downstream services must query a service method rather than directly querying `merchantModel`.

---

## 4. Conclusion & Gate Criteria

Merchant Service extraction should only be authorized once:
1. Direct imports of external schemas (`Ad`, `Order`, `Product`, `Review`, `Voucher`) are completely eliminated from `src/merchant-dashboard/`.
2. The legacy `UsersService` -> `merchantModel.create` registration coupling is replaced with an event-driven hook.
3. The dashboard executes all queries against a local database boundary.
