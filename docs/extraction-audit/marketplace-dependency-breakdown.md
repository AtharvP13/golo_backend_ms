# Marketplace Dependency Extraction Audit

## Objective

This document provides a comprehensive analysis of the internal and external dependencies of the Marketplace-related modules (`products`, `merchant-products`, `ads`, `offers`, and `banners`) in the modular monolith. It classifies each dependency to determine operational blockers and database isolation targets.

---

## Internal Dependency Map

The Marketplace Candidate modules interact with the following internal monolith domains:

### 1. Users Module
- **Role**: Provides authentication context (`JwtAuthGuard`, `RolesGuard`), roles (`UserRole`), and database profile verification.
- **Usage**:
  - `AdsService`, `OffersService`, and `BannersService` query the `User` model to check if an ad poster or advertiser exists.
  - Controllers depend on local auth runtime models and decorators.
- **Classification**: **Required / Shared Contract**
- **Mitigation**: Move DTOs/interfaces to `libs/contracts/`. Authentication verification must be offloaded to the API Gateway, and caller identity must be propagated via request headers (`X-User-Id`).

### 2. Merchants Module
- **Role**: Validates merchant accounts, retrieves category/store profile coordinates, and stores campaign templates.
- **Usage**:
  - `OffersService` and `BannersService` query `Merchant` model to fetch email, name, and categories.
  - Updates campaign template settings (`offerTemplate`) directly in the `merchants` table.
- **Classification**: **Cross-Domain**
- **Mitigation**: Redefine template persistence so templates are stored within the Marketplace's database. Read merchant names and emails asynchronously or via service API calls rather than direct DB queries.

### 3. Payments Module
- **Role**: Campaign activation status updates.
- **Usage**:
  - Kampaigns (banners/offers) possess payment status fields that determine their activation.
- **Classification**: **Cross-Domain**
- **Mitigation**: Refactor to consume a `payment.completed` event to activate campaigns, rather than querying payments or sharing database tables.

### 4. Orders Module
- **Role**: Tied to vouchers and sales statistics.
- **Usage**:
  - No direct imports from Marketplace modules, but `MerchantDashboardService` runs complex MongoDB aggregates matching orders, products, and campaign collections.
- **Classification**: **Hidden**
- **Mitigation**: Ensure dashboard statistics are decoupled via CQRS read models subscribing to order events, allowing complete database partition.

### 5. Reviews Module
- **Role**: Ratings and user feedback.
- **Usage**:
  - Reviews are submitted for campaigns (`offerId`) or specific items.
- **Classification**: **Hidden**
- **Mitigation**: Unidirectional reference (Reviews -> Marketplace). Does not block Marketplace boot or database isolation.

### 6. Vouchers Module
- **Role**: Voucher redemptions decrement product inventory.
- **Usage**:
  - `VouchersService` directly mutates the `merchant_products` collection to update stock numbers on redemption.
- **Classification**: **Cross-Domain**
- **Mitigation**: Vouchers service should emit a `voucher.redeemed` event. The Marketplace service consumes this event to decrement stock count inside its own boundary, preventing cross-domain database writes.

### 7. Kafka Module
- **Role**: Publishing message payloads.
- **Classification**: **Replaceable**
- **Mitigation**: Infrastructure detail. Can be wrapped behind clean event publishers with payload schemas codified under `libs/events/`.

### 8. RedisModule
- **Role**: In-memory caching for listings and campaign lookups.
- **Classification**: **Replaceable**
- **Mitigation**: Local caching concerns can be handled by an independent Redis instance or separate cache db keys.

---

## Dependency Classification Matrix

| Monolith Module | Type of Coupling | Classification | Remediation Plan |
| --- | --- | --- | --- |
| **Users** | Schema injection / Local Guards | **Required / Shared Contract** | Offload auth to Gateway; pass identity headers; export User DTOs to contracts library. |
| **Merchants** | Profile cross-writes / DB query | **Cross-Domain** | Relocate template models to Marketplace DB; replace direct DB checks with service APIs. |
| **Payments** | Campaign status matching | **Cross-Domain** | Switch to event-driven promotion activation via `payment.completed` topics. |
| **Orders** | Read-side Dashboard aggregation | **Hidden** | Implement read models for analytics dashboard (CQRS). |
| **Reviews** | Read-side query references | **Hidden** | None required for Marketplace boot. |
| **Vouchers** | Direct-DB inventory decrement | **Cross-Domain** | Implement async event-driven inventory decrement (`voucher.redeemed`). |
| **Kafka** | Local service imports | **Replaceable** | Standardize event payloads under `libs/events/`. |
| **Redis** | Shared cache key patterns | **Replaceable** | Dedicate an isolated cache prefix / Redis instance. |

---

## Target Database Partitioning

To extract the Marketplace service, the collections must be isolated as follows:

```mermaid
graph TD
    subgraph Marketplace DB Boundary
        ads[(ads)]
        merchant_products[(merchant_products)]
        offers[(offers)]
        banner_promotions[(banner_promotions)]
    end

    subgraph Merchant DB Boundary
        merchants[(merchants)]
    end

    subgraph Users DB Boundary
        users[(users)]
    end

    subgraph Vouchers DB Boundary
        vouchers[(vouchers)]
    end

    vouchers -- "Emit: voucher.redeemed" --> Kafka[Kafka Topic]
    Kafka -- "Listen & Update Inventory" --> merchant_products
    offers -- "Sync Details (API / Event)" --> merchants
```

## Summary Recommendation

The **Marketplace domain is NOT ready for service extraction**. 

Its database boundary is compromised by:
- Write intrusions from the vouchers module.
- Template configuration persistence leaks into the merchants domain.
- Direct database lookup dependencies on users and merchants.

**Hardening Priority**: Move campaign templates to the marketplace database schema, implement Gateway authentication mapping to request headers, and transition inventory stock reduction to an asynchronous event handler.
