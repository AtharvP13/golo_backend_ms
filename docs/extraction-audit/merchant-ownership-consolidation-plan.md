# Merchant Ownership Consolidation Plan

## Objective

This document defines the remediation planning path for merchant write ownership and dependency consolidation. No implementation changes are made.

## Current State

### Current write owner
- The monolith currently owns the existing merchant write path through `src/users/users.service.ts`.
- The merchant-service also has its own write path in `services/merchant-service/src/merchant.service.ts`.
- The gateway in `services/gateway/src/gateway.controller.ts` routes merchant traffic to the merchant-service runtime via `MERCHANT_SERVICE_URL`.

### Current coupling
- Merchant write behavior is split between the monolith and the merchant-service.
- The gateway introduces runtime coupling to the merchant-service pilot.
- This creates a distributed-monolith risk rather than a clean ownership boundary.

## Target State

1. The monolith should remain the authoritative source of truth until formal ownership transfer criteria are met.
2. The merchant-service should become the sole write owner only after the ownership boundary is approved and runtime coupling is removed or gated.
3. Gateway routing should no longer be a permanent dependency for merchant write behavior during the hardening phase.

## Future write owner

- Short term: monolith remains the primary owner for merchant writes.
- Long term: merchant-service becomes the owner only after auth, event ownership, runtime independence, and rollback criteria are satisfied.

## Ownership transfer requirements

The following conditions should be met before any ownership transfer is considered:
1. Auth consolidation completed and validated.
2. Merchant write paths unified and free of dual-write behavior.
3. Gateway dependency removed or strictly isolated from merchant write operations.
4. Event ownership approved and verified.
5. Rollback path documented and tested.

## Dual-write elimination strategy

- Stop treating merchant-service as a parallel write path during hardening.
- Keep merchant writes in the monolith until ownership is formally approved.
- Use event contracts only after the write-owner boundary is clear.

## Gateway dependency removal strategy

- Review and reduce the proxy-based coupling in the gateway for merchant traffic.
- Ensure that merchant-service exposure is treated as a cutover concern, not an always-on dependency.
- Reassess gateway routing only after merchant ownership and runtime independence are stabilized.

## Required Changes

- Clarify the monolith-as-source-of-truth rule during the hardening phase.
- Eliminate the appearance of parallel merchant write authority.
- Limit runtime merchant-service dependencies to clearly approved pilot behaviors.
- Re-score readiness only after these conditions are satisfied.

## Estimated effort

- Ownership analysis and boundary definition: Medium
- Dependency and gateway review: Medium
- Readiness re-scoring and validation: Low

## Verification

Fresh verification run completed for this planning document:
- npm run build: passed
- npm test -- --runInBand: passed (2 test suites, 2 tests)
