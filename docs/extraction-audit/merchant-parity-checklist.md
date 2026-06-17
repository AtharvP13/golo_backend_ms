# Merchant Parity Checklist

## Goal

Use this checklist to verify route signatures, payload schemas, and runtime behaviors between the monolith and any future extracted Merchant microservice before removing legacy endpoints from the monolith.

---

## Route Parity Baseline

| Scope / Feature | Monolith Endpoint | Target Microservice Endpoint | Status | Verification Check |
| --- | --- | --- | --- | --- |
| **Public Profile** | `GET /merchant/public/:merchantId/profile` | `GET /api/merchant/public/:merchantId/profile` | PENDING | Reads profile name, categories, coordinates, and aggregates review ratings. |
| **Public Location** | `GET /merchant/public/:merchantId/store-location` | `GET /api/merchant/public/:merchantId/store-location` | PENDING | Returns store address and coordinates. |
| **Update Location** | `PUT /merchant/store-location` | `PUT /api/merchant/store-location` | PENDING | Requires JWT auth header. Updates store coordinates and emits coordinates event. |
| **Get Location** | `GET /merchant/store-location` | `GET /api/merchant/store-location` | PENDING | Returns coordinate profiles for authenticated merchant. |
| **Nearby Search** | `GET /merchant/nearby` | `GET /api/merchant/nearby` | PENDING | Queries merchants within a radius using the Haversine formula. |
| **Update Profile** | `PUT /merchant/profile` | `PUT /api/api/merchant/profile` | PENDING | Updates store category, subcategories, metadata, and photos. |
| **Update Notifications** | `POST /merchant/notification-settings` | `POST /api/merchant/notification-settings` | PENDING | Toggles email, order, promotion, and push notifications. |
| **Public Products** | `GET /merchant/products/public/:merchantId` | `GET /api/merchant-products/public/:merchantId` | PENDING | Lists public product inventory with pagination. |
| **Public Item** | `GET /merchant/products/public/item/:productId` | `GET /api/merchant-products/public/item/:productId` | PENDING | Retrieves individual product by ID. |
| **Create Product** | `POST /merchant/products` | `POST /api/merchant-products` | PENDING | Inserts product into inventory and maps status based on stock volume. |
| **List My Products** | `GET /merchant/products` | `GET /api/merchant-products` | PENDING | Returns auth merchant product catalog with inventory stats. |
| **Get My Product** | `GET /merchant/products/:productId` | `GET /api/merchant-products/:productId` | PENDING | Returns details of owned product. |
| **Update Product** | `PUT /merchant/products/:productId` | `PUT /api/merchant-products/:productId` | PENDING | Modifies product pricing and stock. |
| **Delete Product** | `DELETE /merchant/products/:productId` | `DELETE /api/merchant-products/:productId` | PENDING | Removes product from database and emits delete event. |
| **Dashboard Summary** | `GET /merchant-dashboard/summary` | `GET /api/merchant-dashboard/summary` | PENDING | Aggregates revenue, views, reviews, and latest orders. |
| **Device Breakdown** | `GET /merchant-dashboard/analytics/device-breakdown` | `GET /api/merchant-dashboard/analytics/device-breakdown` | PENDING | Compiles platform metrics (Mobile vs Desktop). |
| **Top Regions** | `GET /merchant-dashboard/analytics/top-regions` | `GET /api/merchant-dashboard/analytics/top-regions` | PENDING | Lists top cities by ad exposure. |
| **Top Products** | `GET /merchant-dashboard/analytics/top-products` | `GET /api/merchant-dashboard/analytics/top-products` | PENDING | Lists products by view and purchase count. |
| **Retention Stats** | `GET /merchant-dashboard/analytics/events` | `GET /api/merchant-dashboard/analytics/events` | PENDING | Compiles retention ratios and customer counts. |
| **Dashboard Trend** | `GET /merchant-dashboard/analytics/trend` | `GET /api/merchant-dashboard/analytics/trend` | PENDING | Returns order count trends by page bucket (weekly/monthly). |
| **Realtime Analytics** | `GET /merchant-dashboard/analytics/realtime` | `GET /api/merchant-dashboard/analytics/realtime` | PENDING | Orchestrates trend, products, regions, and device aggregates. |
| **Loyalty Leaderboard** | `GET /merchant-dashboard/loyalty-leaderboard` | `GET /api/merchant-dashboard/loyalty-leaderboard` | PENDING | Queries customer lists with loyalty points matching the merchant ID. |

---

## Cutover Gate Verification Rules

Before migrating traffic to the extracted Merchant service:
1. **Endpoint Parity**: All 22 routes listed above must exist and accept/return the same request/response DTO structures.
2. **Event Parity**: Core lifecycle events (`merchant.created`, `merchant.updated`, `merchant.product.created`) must emit verified payload versions.
3. **Database Consistency**: Verify that the new service handles historical entries correctly and connects to the migrated/restructured `merchants` and `merchant_products` databases.
4. **Auth Parity**: Confirm that roles guard logic permits merchants and admin accounts correctly, using user header attributes injected by the Gateway.
5. **No Direct Queries**: Monolith code must have zero references to `merchantModel` and `merchantProductModel`, and must delegate all queries to client APIs or async read models.
