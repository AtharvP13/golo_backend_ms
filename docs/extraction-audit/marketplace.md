# Marketplace Extraction Audit

## Audit Outcome

The Marketplace domain is **NOT EXTRACTABLE** in its current state.

Although the modular monolith has distinct directories for `products`, `merchant-products`, `ads`, `offers`, and `banners`, the logical "Marketplace" boundary is heavily entangled with the database schemas and services of the `users` and `merchants` domains. Furthermore, downstream modules (such as `vouchers` and the `merchant-dashboard`) bypass service interfaces to perform direct MongoDB queries and updates on marketplace collections.

---

## Executive Summary

The primary conclusion of this audit is that **Marketplace Hardening** must be completed inside the monolith before any extraction can be attempted.

### Key Findings
1. **Bidirectional Persistence Coupling**: The `offers` and `banners` modules write campaign template configurations directly onto the `merchants` collection in MongoDB.
2. **Shared Model Cross-Injections**: Both `OffersService` and `BannersService` inject and query the `Merchant` and `User` models directly to validate user accounts and load profiles.
3. **Database Write Intrusion**: The `vouchers` module directly updates stock counts inside the `merchant_products` collection on voucher redemption, bypassing the inventory owner.
4. **Auth & Identity Lock-in**: All controllers use local passport-based guards (`JwtAuthGuard`, `RolesGuard`) and import monolith `UserRole` structures directly.

---

## Current Marketplace Domain Scope

The logical Marketplace domain covers the following active features across five sub-directories in `src/`:

1. **Classified Ads & Listings** (`src/ads/`):
   - Exposes REST endpoints to submit, edit, search, locate, and report customer-facing advertisements.
   - Core files:
     - [ads.controller.ts](file:///c:/place/nexa/GOLO_backen_new/src/ads/ads.controller.ts)
     - [ads.service.ts](file:///c:/place/nexa/GOLO_backen_new/src/ads/ads.service.ts)
     - [ad.schema.ts](file:///c:/place/nexa/GOLO_backen_new/src/ads/schemas/category-schemas/ad.schema.ts)

2. **Merchant Inventory Catalog** (`src/merchant-products/`):
   - Manages active product catalogs for merchants.
   - Core files:
     - [merchant-products.controller.ts](file:///c:/place/nexa/GOLO_backen_new/src/merchant-products/merchant-products.controller.ts)
     - [merchant-products.service.ts](file:///c:/place/nexa/GOLO_backen_new/src/merchant-products/merchant-products.service.ts)
     - [merchant-product.schema.ts](file:///c:/place/nexa/GOLO_backen_new/src/merchant-products/schemas/merchant-product.schema.ts)

3. **Promotions & Offers** (`src/offers/`):
   - Handles campaign submissions, discount structures, templates, and loyalty reward parameters.
   - Core files:
     - [offers.controller.ts](file:///c:/place/nexa/GOLO_backen_new/src/offers/offers.controller.ts)
     - [offers.service.ts](file:///c:/place/nexa/GOLO_backen_new/src/offers/offers.service.ts)
     - [offer-promotion.schema.ts](file:///c:/place/nexa/GOLO_backen_new/src/offers/schemas/offer-promotion.schema.ts)

4. **Campaign Banners** (`src/banners/`):
   - Manages banner advertisements displayed on the homepage and specific categories.
   - Core files:
     - [banners.controller.ts](file:///c:/place/nexa/GOLO_backen_new/src/banners/banners.controller.ts)
     - [banners.service.ts](file:///c:/place/nexa/GOLO_backen_new/src/banners/banners.service.ts)
     - [banner-promotion.schema.ts](file:///c:/place/nexa/GOLO_backen_new/src/banners/schemas/banner-promotion.schema.ts)

5. **Legacy Products Catalog** (`src/products/`):
   - A secondary products implementation. It is inactive in the composition root (`app.module.ts`) but is imported and queried directly by `MerchantDashboardService`.
   - Core files:
     - [products.controller.ts](file:///c:/place/nexa/GOLO_backen_new/src/products/products.controller.ts)
     - [products.service.ts](file:///c:/place/nexa/GOLO_backen_new/src/products/products.service.ts)
     - [product.schema.ts](file:///c:/place/nexa/GOLO_backen_new/src/products/schemas/product.schema.ts)

---

## Collections and Data Ownership

The marketplace models are persisted across multiple collections:

| Collection | Monolith Owner | Target State | Coupling Level |
| --- | --- | --- | --- |
| **`ads`** | `AdsModule` | Owned by Marketplace | **Medium** (Linked to User IDs) |
| **`merchant_products`** | `MerchantProductsModule` | Owned by Marketplace | **High** (Written to by Vouchers) |
| **`offers`** | `OffersModule` | Owned by Marketplace | **High** (Embedded Product arrays, read by Vouchers) |
| **`banner_promotions`** | `BannersModule` | Owned by Marketplace | **High** (Embedded Product arrays, read by Vouchers) |
| **`products`** | `ProductsModule` | Merge with `merchant_products` | **Low** (Isolated schema) |

---

## Dependency Findings

### 1. Merchant Profile and User Template Writes
The most critical database ownership violation occurs inside `OffersService` and `BannersService`. 
- When a merchant saves an offer template (`saveOfferTemplate`), the offers service directly writes to the `merchants` collection:
  ```typescript
  await this.merchantModel.findByIdAndUpdate(merchantId, { offerTemplate: templateData });
  ```
- This structure places promotion configuration inside the merchant core profile document, causing database cross-writes across domain boundaries.

### 2. Direct Cross-Domain Model Injections
- `OffersService` and `BannersService` inject and call `@InjectModel('Merchant')` and `@InjectModel('User')`. They perform database reads on user accounts and merchant categories during campaign instantiation.
- `AdsService` injects `@InjectModel('User')` to verify whether an ad's poster exists in the system before saving.

### 3. Downstream Intrusion on Stock Inventory
- During voucher redemption, `VouchersService` (from the vouchers domain) executes direct database writes on the marketplace products collection:
  ```typescript
  const updated = await this.merchantProductModel.findOneAndUpdate(
    { _id: pid, stockQuantity: { $gt: 0 } },
    { $inc: { stockQuantity: -1 } }
  );
  ```
- This bypasses the product module's validation logic entirely and exposes raw table internals.

---

## Events and Messaging Boundaries

Marketplace-related services emit and consume the following Kafka events:

### Emitted Events:
- `offer.promotion.submitted` – Emitted when an offer request is created.
- `offer.promotion.reviewed` – Emitted on status changes.
- `offer.promotion.deleted` – Emitted on offer deletion.
- `merchant.product.created` – Emitted on product catalog creation.
- `merchant.product.deleted` – Emitted on product catalog deletion.
- `ad.created.v1`, `ad.expired.v1`, `ad.deleted.v1` – Emitted for classified ads.

### Consumed Events:
- None. Currently, all coordination between Marketplace, Merchants, and Vouchers is synchronous and direct-DB bound. Payloads are not formalized under `libs/events/`.

---

## Extraction Readiness Scorecard

| Assessment Dimension | Score | Primary Blocker |
| --- | --- | --- |
| **Boot Independence** | 3/10 | Cannot initialize without `User` and `Merchant` schemas loaded in the Mongoose environment. |
| **DB Ownership** | 2/10 | Template settings are written into the merchant collection; Vouchers service directly mutates product stock in DB. |
| **Event Ownership** | 5/10 | Kafka topics are active, but lacking formalized event validation schemas in `libs/`. |
| **Auth Dependency** | 4/10 | Rely on monolith local `JwtAuthGuard` and role enum types from the `users` directory. |
| **Contract Readiness** | 3/10 | No shared contracts are in use; DTOs are declared locally and cross-imported. |
| **Total Score** | **3.4 / 10** | **NOT EXTRACTABLE** |

---

## Required Hardening Actions

To prepare the Marketplace domain for extraction, the following actions must be taken:

1. **Isolate Campaign Templates**:
   - Move `offerTemplate` and banner templates out of the `Merchant` schema.
   - Persist templates within a local `templates` or `offers` collection owned exclusively by the Marketplace domain.

2. **Decouple User and Merchant Profile Injections**:
   - Replace direct database calls to `userModel` and `merchantModel` with API requests (routed through the gateway) or event-driven read models.
   - Read user profiles via gateway-propagated HTTP headers (`X-User-Id`, `X-User-Roles`).

3. **Establish an Inventory API / Event coordination**:
   - `VouchersService` must not perform `findOneAndUpdate` operations on the products table.
   - Refactor this flow so `VouchersService` publishes a `voucher.redeemed` event, which the Marketplace module consumes to safely update stock counts locally.

4. **Consolidate Product Models**:
   - Eliminate the duplicate `ProductsModule` and consolidate all product catalog features into `MerchantProductsModule`.

5. **Formalize Event and DTO Contracts**:
   - Migrate local DTOs and event schemas to `libs/contracts/` and `libs/events/`.
