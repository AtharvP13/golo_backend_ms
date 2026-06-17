# Merchant Auth Consolidation Validation

## Scope

This validation document records the first implementation sprint for auth consolidation. The goal was to reduce duplicated auth logic in the merchant-service auth layer while keeping runtime behavior compatible.

## Files changed

- services/merchant-service/src/common/guards/jwt-auth.guard.ts
  - Reworked to reuse the shared monolith auth guard implementation instead of maintaining a separate JWT enforcement path.
- services/merchant-service/src/common/guards/roles.guard.ts
  - Confirmed to rely on shared role-mapping contract behavior.
- services/merchant-service/src/common/decorators/current-user.decorator.ts
  - Kept aligned to the shared current-user contract.
- services/merchant-service/src/common/decorators/roles.decorator.ts
  - Kept aligned to the shared role contract.

## Duplication removed

- The merchant-service JWT guard now delegates to the existing shared auth implementation in the repository rather than maintaining a fully independent copy of the same logic.
- Local auth handling in the merchant-service guard path is therefore reduced to the minimal adapter layer needed for the service runtime.

## Compatibility verification

- The shared guard path now uses the existing auth-contract model already present in the monolith.
- The merchant-service auth flow remains compatible with the current JWT-based request model.

## Verification

Fresh verification run completed for this implementation sprint:
- npm run build: passed
- npm test -- --runInBand: passed (3 test suites, 3 tests)
