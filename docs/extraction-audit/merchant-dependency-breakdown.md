# Merchant Dependency Extraction Audit

## Objective

This audit maps the dependency surface of the Merchant domain in the modular monolith before any extraction attempts are planned. It identifies direct, indirect, and hidden couplings, classifies them based on architectural impact, and outlines the data ownership model required for microservice readiness.

---

## Internal dependencies

The merchant domain (comprising `merchants`, `merchant-products`, and `merchant-dashboard`) interacts with the following internal monolith modules:

1. **UsersModule**:
   - Holds the primary `Merchant` schema, `PendingMerchantLocation` schema, registration handlers, and auth strategy guards/decorators.
2. **ReviewsModule**:
   - Queried for compiling profile rating averages and listing reviews on dashboards.
3. **OrdersModule**:
   - Queried for revenue calculations, order trends, and customer retention stats on dashboards.
4. **ProductsModule**:
   - Queried for top products metrics.
5. **AdsModule**:
   - Queried for ad view statistics, platform breakdowns, and regional reach.
6. **VouchersModule**:
   - Queried for voucher redemption trends on dashboards.
7. **KafkaModule**:
   - Used for publishing and consuming events regarding profiles, locations, products, and dashboard summary triggers.
8. **RedisModule**:
   - Used for caching profiles, product lists, and storing daily redemption metrics.

---

### Dependency classification

| Dependency | Current role in Merchant | Classification | Why |
| --- | --- | --- | --- |
| **UsersModule** | Owns the `Merchant` database schema, JWT auth strategies, guards, roles, and onboarding initialization. | **Required / Shared Contract** | Token validation and core identity profiles are platform-wide. Must be decoupled via Gateway auth and an independent Auth Service. |
| **ReviewsModule** | Provides review data to compile merchant profiles and dashboard summaries. | **Cross-domain** | Rating calculations directly query the `reviews` collection. Should be replaced with an API call or async aggregation. |
| **OrdersModule** | Ingested for dashboard sales volume, revenue, and customer repeat metrics. | **Cross-domain** | The dashboard queries the `orders` collection directly. Requires refactoring via event-driven replication (CQRS). |
| **ProductsModule** | Queried for top-performing items on the dashboard. | **Cross-domain** | Dashboard aggregations reference the `products` collection directly. |
| **AdsModule** | Ingested for views, reach, and platform distribution. | **Cross-domain** | Directly queries `ads` records. Should be handled via asynchronous read models. |
| **VouchersModule** | Used for voucher redemption charts. | **Cross-domain** | Direct read of `vouchers` collection. Should be event-driven. |
| **KafkaModule** | Handles message publishing (`merchant.*`) and consumption. | **Replaceable** | Standard infrastructure concern. Can be wrapped behind clean event contracts under `libs/`. |
| **RedisModule** | Caches lists, profiles, and tracks daily voucher redemptions. | **Replaceable** | Standard infrastructure concern. Caching logic should be encapsulated locally. |

---

### Direct dependency notes

- **UsersModule**:
  - `MerchantsController` is heavily protected by `JwtAuthGuard` and uses `@CurrentUser()`.
  - `MerchantProductsController` is protected by `RolesGuard` and checks `UserRole.MERCHANT`.
  - `MerchantsService` runs `userModel.findById(merchantId)` to resolve core identity fields.
  - *Mitigation*: The upcoming Auth Service cutover and Gateway routing will handle token validation, passing identity claims via request headers (e.g., `X-User-Id`, `X-User-Roles`).
- **Cross-Domain Aggregate Queries**:
  - `MerchantDashboardService` performs complex aggregate lookups across `ads`, `orders`, `products`, `reviews`, `users`, and `vouchers`.
  - *Mitigation*: Extracting this as-is would create an unstable service. The dashboard must be decoupled by utilizing event-driven read models. The service should listen to events like `order.status.updated` and locally increment dashboard metrics.

---

## Database ownership

To achieve database isolation, the merchant service must own its tables, and downstream services must stop accessing them directly.

| Collection / store | Current state | Target state | Notes |
| --- | --- | --- | --- |
| **merchants** | Owned by `UsersModule`. | **Owned by Merchant Service** | Move `merchant.schema.ts` to the merchant boundary. |
| **merchant_products** | Owned by `MerchantProductsModule`. | **Owned by Merchant Service** | Already isolated and index-optimized. |
| **pending_merchant_locations** | Owned by `UsersModule`. | **Owned by Merchant Service** | Used strictly for temporary location onboarding. |
| **users** | Queried directly for profile summaries and loyalty point leaderboards. | **Cross-domain** | Access user name/email via API or replication. Maintain loyalty points in an orders/loyalty microservice. |
| **reviews** | Aggregated directly for merchant ratings. | **Cross-domain** | Subscribe to a `review.published` event to update merchant rating aggregates locally. |
| **orders** | Aggregated for dashboard analytics. | **Cross-domain** | Subscribe to `order.placed` / `order.completed` events to update local sales counts. |
| **vouchers** | Aggregated for redemption trends. | **Cross-domain** | Subscribe to `voucher.redeemed` events to compile redemptions locally. |

---

## External integrations

| Integration | Current role | Classification | Extraction note |
| --- | --- | --- | --- |
| **JWT** | Guarding API endpoints. | **Required** | Delegate token signature verification to the API Gateway. The service only reads payload headers. |
| **Kafka** | Profile/location/product update notifications. | **Required** | Transition to structured event contracts defined in `libs/`. |
| **Redis** | Query caching and transient analytics storage. | **Optional** | Maintain a local cache instance dedicated to the Merchant database boundary. |

---

## Readiness conclusion

The dependency audit confirms that the **Merchant domain is tightly coupled to the monolith data layer**. 

1. **The Core Profile** is blocked by schema ownership inside `UsersModule` and onboarding hooks in `UsersService`.
2. **The Dashboard** is a monolithic query engine that directly reads 6 external collections, making database separation impossible in its current state.
3. **The Products Catalog** (`merchant-products`) is the only sub-domain that is technically ready for isolation, as it owns its collection and avoids direct cross-domain imports.

**Recommendation**: Hold further extraction steps. Prioritize moving the `Merchant` schema into the merchants module, adopting the API Gateway for authentication headers, and rewriting the dashboard to follow an asynchronous, event-driven pattern (CQRS).
