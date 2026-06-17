# GOLO Backend Architecture Audit

## 1. Current architecture baseline

The project is currently a modular monolith built with NestJS + TypeScript and wired through a single application entry point in src/app.module.ts. Feature modules are imported into a single root module, which means the business logic, data access, cache, queues, and runtime concerns still share one process.

### Module map

Core runtime:
- src/app.module.ts – root composition root
- src/main.ts – HTTP bootstrap, CORS, validation, Kafka microservice bootstrap
- src/app.controller.ts – health endpoints and top-level status

Domain modules currently imported by the root module:
- ads
- users
- merchants
- payments
- chats
- calls
- reports
- audit-logs
- analytics
- merchant-products
- merchant-dashboard
- banners
- offers
- orders
- vouchers
- reviews

### Architectural conclusion

This is not yet a microservices deployment. It is a modular monolith with clear domain boundaries that can be extracted safely after stabilization and shared-infra preparation.

## 2. Data ownership and persistence map

The application currently relies on MongoDB as its primary data store and Mongoose models are organized per domain. The main ownership areas are:

- Ads / listings: src/ads/
- Users / auth / profiles: src/users/
- Merchants / merchant catalog: src/merchants/
- Products / merchant products: src/merchant-products/
- Orders / vouchers / reviews: src/orders/, src/vouchers/, src/reviews/
- Analytics / reports / audit logs: src/analytics/, src/reports/, src/audit-logs/

This means the first extraction candidates should be the domains with the least cross-dependency, not the entire system at once.

## 3. External infrastructure inventory

### MongoDB
- Initialized in src/app.module.ts via MongooseModule.forRootAsync
- Runtime fallback URI exists for local/dev support
- The app currently depends on a shared MongoDB instance for the monolith

### Redis
- Managed by src/common/services/redis.service.ts
- Used as a cache and health-check dependency
- Controlled via config.redis.enabled and related environment values

### Kafka
- Managed by src/kafka/kafka.service.ts
- Topic contracts are centralized in src/common/constants/kafka-topics.ts
- Kafka is optional at runtime and falls back safely when disabled

## 4. Event / integration inventory

Key message domains currently represented in the Kafka topic constants include:
- ads / promotion / moderation
- users / auth / profile updates
- payments
- chat / call interactions
- analytics / reports / audit logs
- orders / vouchers / reviews / merchant dashboard

This gives the platform a strong foundation for future domain-level service extraction, but the current runtime still uses one shared application process.

## 5. Stabilization actions started

The following Phase 0 / stabilization work has been started in the codebase:

1. Added a baseline health surface for the monolith.
2. Added Swagger/OpenAPI documentation support for the API.
3. Kept Kafka and Redis optional so the app can start even when shared infra is unavailable.

## 6. Recommended next steps

1. Keep the monolith stable and document runtime dependencies.
2. Introduce a standard health-check and observability contract for all modules.
3. Extract shared contracts (auth, common DTOs, event schemas, logging) before any service split.
4. Introduce an API gateway only after the shared foundation is in place.
5. Extract one domain at a time, starting with the lowest-coupling module.

## 7. Extraction readiness phase

The current codebase is now ready for the next phase: service-extraction readiness.

Priority order for the first real split:
1. Payments — lowest coupling and a narrow domain surface.
2. Merchants — clear business boundary with moderate dependencies.
3. Ads / Users — higher coupling, so they should be decomposed later once the shared contracts are in place.

This keeps the migration low-risk and production-oriented instead of trying to split the whole platform at once.
