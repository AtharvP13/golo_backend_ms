# Distributed Monolith Review

## Scope
This review classifies the remaining merchant runtime dependencies found during Sprint 3 implementation and validation.

## Search findings
| Finding | Evidence | Classification | Rationale |
| --- | --- | --- | --- |
| Merchant API path routed to a pilot service | services/gateway/src/gateway.controller.ts | BLOCKER | The gateway previously selected the merchant-service runtime for merchant traffic, which is the clearest distributed-monolith coupling in the current path. |
| Merchant-service write path remains active in the pilot service | services/merchant-service/src/merchant.service.ts | NEEDS REFACTOR | The pilot service contains write operations and event publishing, so it remains a boundary-sensitive runtime dependency even when writes are disabled by default. |
| Monolith merchant writes still exist in the source-of-truth path | src/users/users.service.ts | ACCEPTABLE | These writes are currently the monolith-owned path and are appropriate while ownership remains under hardening. |
| MERCHANT_SERVICE_URL / localhost:3102 runtime dependency | services/gateway/src/gateway.controller.ts | BLOCKER | This is the direct runtime coupling that keeps the platform path dependent on the pilot service. |
| Direct synchronous write flows across service boundaries | services/merchant-service/src/merchant.service.ts + src/users/users.service.ts | NEEDS REFACTOR | The write path is split across the monolith and the pilot service, which creates dual-ownership risk. |

## Summary
The main distributed-monolith risk is no longer the merchant-service write guard itself; it is the existence of a service runtime dependency in the merchant request path. The gateway fix removes the default merchant-service routing, but the architecture still requires further ownership and event-boundary hardening before it can be treated as production-ready.

## Verification
- npm run build: passed
- npm test -- --runInBand: passed (4 test suites, 9 tests)
