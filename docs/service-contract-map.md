# Service Contract Map

This document captures the contract-facing dependencies that the platform foundation must preserve while the monolith remains the runtime baseline.

## Current contract boundaries

| Producer | Consumer | Contract | Version | Transport | Notes |
| --- | --- | --- | --- | --- | --- |
| Users | Auth / session flows | JWT payload, login response, user profile shape | v1 | In-process / HTTP | Shared auth contract should be sourced from libs/auth rather than duplicated. |
| Payments | Orders / analytics | Payment created, verified, failed, refunded events | v1 | Kafka / internal service events | Extraction is currently paused until auth and shared contracts are stabilized. |
| Ads | Recommendations / merchants | Ad listing, category, promotion metadata | v1 | In-process / HTTP | Domain data is still coupled to the monolith and should stay behind the platform boundary. |
| Merchants | Offers / products / dashboard | Merchant profile, store-location, category metadata | v1 | In-process / HTTP | Needs explicit ownership before any split. |
| Reports | Admin dashboards / audit logging | Report status, moderation outcomes, audit trail | v1 | Kafka / internal events | Event-driven path should use versioned contracts under libs/events. |

## Shared contract guidance

1. Prefer shared DTOs and event payloads from libs/contracts and libs/events instead of local copies.
2. Keep versioned event names under libs/events/v1 so producers and consumers can evolve safely.
3. Require each extraction candidate to document its producer/consumer mapping before a service is split.

## Gateway expectations

- The gateway should preserve request IDs and forward them to upstream services.
- Health checks should report both the gateway itself and the monolith target.
- All service-to-service contracts should be referenced from shared libraries, not recreated in the gateway layer.
