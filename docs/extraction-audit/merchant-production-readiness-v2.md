# Merchant Production Readiness Re-Score

## Scope

This re-score uses the completed audit set and recent implementation checks to assess the current readiness posture for merchant extraction. No new extraction or implementation work is performed in this assessment.

## Inputs used
- docs/extraction-audit/merchant-hardening-review.md
- docs/extraction-audit/merchant-auth-alignment.md
- docs/extraction-audit/merchant-runtime-dependencies.md
- docs/extraction-audit/merchant-ownership-review.md
- docs/extraction-audit/merchant-auth-consolidation-validation.md
- docs/extraction-audit/merchant-ownership-validation.md

## Current readiness score

Estimated current readiness score: 52 / 100

Reasoning:
- Auth consolidation has improved the auth surface, but the merchant-service auth path is not yet fully standardized.
- Ownership enforcement has improved boundary safety, but the gateway still introduces a service-runtime dependency for merchant traffic.
- The distributed-monolith risk is lower than the earlier baseline, but not yet at a cutover-ready level.

## Remaining blockers

1. Gateway-level runtime dependency on the merchant-service pilot for merchant paths.
2. Merchant write ownership remains split between the monolith and the pilot service at the architecture level.
3. Auth duplication is reduced but not yet fully unified into a single shared path across the merchant-service boundary.
4. Event ownership and runtime independence still require formal verification before cutover discussion.

## Critical blockers

- Direct Monolith → Merchant Service runtime coupling through the gateway route path.
- Unresolved merchant write ownership semantics.
- Service-level auth drift that still needs shared-contract alignment.

## Nice-to-have improvements

- Add explicit gateway routing policies for merchant routes to make the boundary more observable.
- Strengthen regression coverage around auth and ownership boundaries.
- Add operational indicators to confirm which path owns merchant writes at runtime.

## Updated extraction recommendation

NEEDS REFACTOR BEFORE EXTRACTION

## Summary

The project has moved beyond pure planning and has started to address the highest-risk blockers, but the current architecture is still not mature enough for cutover. The correct next phase remains implementation on the existing blockers, followed by a fresh readiness re-score after those fixes are verified.

## Verification

Fresh verification run completed for this re-score:
- npm run build: passed
- npm test -- --runInBand: passed (3 test suites, 3 tests)
