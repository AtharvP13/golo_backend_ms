# Merchant Ownership & Dual-Write Review

## Scope

This document evaluates the current ownership boundary for merchant data, the write paths in the monolith and merchant service, the event flow, and the readiness of the pilot for further extraction.

## Executive answer

1. Who currently owns Merchant data?
   - The monolith remains the source-of-truth path for merchant profile writes in the current review, because the merchant data is still created and read through `src/users/users.service.ts` and the monolith-local merchant collection.
   - The merchant service also has its own merchant-domain service and Mongoose model, which means the pilot can mutate merchant data independently at runtime.

2. Is there any dual-write risk?
   - Yes, there is an ownership and dual-write risk because both the monolith and the merchant-service path can operate on merchant-domain records and publish merchant events.

3. Can merchant-service mutate merchant data independently?
   - Yes. The merchant-service writes to its own merchant model and event publishing path in `services/merchant-service/src/merchant.service.ts`.

4. Does the monolith remain source-of-truth?
   - For the current review phase, the monolith remains the primary local owning path, but the separate pilot service and gateway routing introduce a distributed-monolith pattern that weakens the boundary.

5. What conditions must be met before ownership transfer?
   - Clear ownership rules for merchant writes
   - No direct runtime gateway dependency from the platform path to the pilot service
   - Shared auth and contract alignment
   - Verified event ownership and no dual-write conflict

## Ownership matrix

| Area | Current owner | Evidence | Readiness |
| --- | --- | --- | --- |
| Merchant profile creation / direct merchant writes in monolith | Monolith | src/users/users.service.ts uses `merchantModel.create(...)` and local merchant profile logic | SAFE for current phase, but not enough for extraction cutover |
| Merchant service persistence | Merchant service | services/merchant-service/src/merchant.service.ts uses its own Mongoose merchant model | Needs formal ownership approval |
| Gateway routing to merchant service | Platform/gateway layer | services/gateway/src/gateway.controller.ts forwards `/api/merchant/*` to `MERCHANT_SERVICE_URL` | SHOULD_REVERT before continued extraction |
| Kafka merchant events | Shared event surface, currently used by merchant-service | services/merchant-service/src/merchant.service.ts publishes `merchant.created.v1`, `merchant.updated.v1`, `merchant.suspended.v1`, `merchant.approved.v1` | Needs explicit ownership rules |

## Write-path matrix

| Write path | Source | Target | Ownership status |
| --- | --- | --- | --- |
| Monolith user/merchant registration | src/users/users.service.ts | Monolith merchant collection | Monolith-owned today |
| Merchant service create/update/delete operations | services/merchant-service/src/merchant.service.ts | Merchant-service merchant model | Pilot-owned, not yet approved as final owner |
| Gateway proxy for merchant routes | services/gateway/src/gateway.controller.ts | Merchant service over HTTP | Runtime dependency; distributed-monolith risk |

## Event-flow diagram

```mermaid
flowchart LR
  A[Monolith user/merchant write path] --> B[Monolith merchant collection]
  C[Gateway /api/merchant/* route] --> D[Merchant service]
  D --> E[Merchant-service merchant model]
  D --> F[Kafka merchant events]
  B -. shared ownership risk .-> E
```

## Readiness score

- Ownership clarity: 4/10
- Runtime dependency control: 3/10
- Event ownership certainty: 4/10
- Overall readiness for further merchant extraction: 4/10

## Final verdict

REVERT_CHANGES_BEFORE_CONTINUING

## Verification

Fresh verification run completed for this review:
- npm run build: passed
- npm test -- --runInBand: passed (2 test suites, 2 tests)
