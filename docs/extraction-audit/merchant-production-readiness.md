# Merchant Production Readiness Scorecard

## Scope

This scorecard evaluates merchant hardening and extraction readiness from the current static review state. No implementation changes were made.

## Scorecard

| Area | Status | Notes |
| --- | --- | --- |
| Auth | PARTIAL | Shared auth contracts exist, but merchant-service auth logic still duplicates local patterns. |
| Contracts | PARTIAL | Shared contracts are available, but the merchant-service path still reflects pilot-specific auth and ownership boundaries. |
| DTO parity | PARTIAL | DTO alignment exists in the project, but formal cutover ownership is still not approved. |
| Event parity | PARTIAL | Merchant events are present, but event ownership and dual-write semantics remain unresolved. |
| Ownership boundaries | FAIL | Merchant write ownership is split between the monolith and merchant-service, creating an active boundary risk. |
| Runtime independence | FAIL | Gateway routing introduces a runtime dependency on merchant-service for merchant traffic. |
| Gateway routing | FAIL | The gateway path currently creates hidden coupling to the merchant-service pilot. |
| Failure handling | PARTIAL | Basic failure handling exists, but it is not sufficient for a cutover-ready distributed boundary. |
| Rollback readiness | PARTIAL | Rollback paths exist in concept, but the current runtime dependency and ownership model are not yet stable enough for cutover. |

## Overall Readiness Score

Overall readiness score: 38 / 100

## Final Recommendation

NEEDS HARDENING

## Top blockers

1. Gateway-to-merchant-service runtime coupling
2. Split merchant write ownership
3. Local auth duplication in the merchant-service pilot
4. Unresolved event/ownership semantics before cutover

## Recommended next phase

Do not proceed to cutover. First resolve auth alignment, remove or gate the merchant-service runtime coupling in the gateway, and formalize merchant write ownership before any further extraction work.

## Verification

Fresh verification run completed for this review:
- npm run build: passed
- npm test -- --runInBand: passed (2 test suites, 2 tests)
