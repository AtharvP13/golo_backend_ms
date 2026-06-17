# Merchant Ownership Resolution Review

## Objective

This document reviews the current ownership and dependency model for merchant writes and the merchant-service pilot, without implementing changes.

## Files reviewed
- services/merchant-service/src/merchant.service.ts
- src/users/users.service.ts
- services/gateway/src/gateway.controller.ts

## Current Architecture

- The monolith still contains merchant write logic in `src/users/users.service.ts`, including merchant profile creation and merchant owner lookups.
- The merchant-service has its own merchant write and mutation path in `services/merchant-service/src/merchant.service.ts`, with local persistence and Kafka event publishing.
- The gateway forwards `/api/merchant/*` traffic to `MERCHANT_SERVICE_URL` in `services/gateway/src/gateway.controller.ts`, creating a runtime dependency from the platform path to the merchant-service pilot.

## Who owns Merchant writes today?

Today, merchant writes are split across two runtime owners:
1. The monolith owns the existing merchant profile and registration path.
2. The merchant-service owns its own merchant mutation logic and event publication path.

This split is the core ownership risk for the current extraction phase.

## Who should own Merchant writes after extraction?

After a formal cutover, Merchant writes should belong to the dedicated Merchant service only, and the monolith should stop owning merchant write operations. However, that transfer must be gated by contract, auth, event ownership, and rollback readiness.

## Are there dual-write paths?

Yes, there is a dual-ownership pattern in the current architecture:
- monolith write path
- merchant-service write path
- gateway routing to the pilot service

This creates duplicate write authority in the same domain and increases distributed-monolith risk.

## Are there monolith → merchant-service runtime dependencies?

Yes. The gateway path uses `MERCHANT_SERVICE_URL` and `transport.request(...)` to send merchant traffic to the merchant-service runtime. Even though the monolith service logic itself does not contain direct `fetch`/`axios` calls in the reviewed path, the gateway introduces a real runtime dependency on the merchant-service.

## Does the gateway create hidden coupling?

Yes. The gateway is the hidden runtime coupling layer. It makes merchant traffic depend on the pilot service and therefore creates a distributed-monolith-style dependency even if the lower-level domain logic remains separated.

## What must be removed before cutover?

Before cutover, the following must be resolved or removed:
1. Direct runtime routing from the platform/gateway path to the merchant-service pilot for merchant traffic.
2. Any ambiguity in merchant write ownership.
3. Shared auth and event ownership alignment.
4. Formal rollback and failure-handling criteria.

## Target Architecture

- The monolith should remain the source of truth until cutover approval.
- The merchant-service should become the only owner of merchant writes only after ownership, event, and gateway dependencies are formally consolidated.
- Gateway routing for merchant traffic should be treated as a cutover concern, not a permanent pilot dependency.

## Risk Assessment

- Ownership ambiguity: High
- Dual-write risk: High
- Gateway coupling: High
- Runtime independence: Partial

## Recommended Remediation

1. Revert or gate the gateway-based merchant pilot dependency.
2. Separate merchant write ownership from service pilot exposure.
3. Standardize auth and event ownership before any cutover decision.
4. Reassess readiness only after the above conditions are satisfied.

## Final verdict

NEEDS_REFACTOR

## Verification

Fresh verification run completed for this review:
- npm run build: passed
- npm test -- --runInBand: passed (2 test suites, 2 tests)
