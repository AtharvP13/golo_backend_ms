# Merchant Auth Consolidation Plan

## Objective

This plan documents the remediation path for merchant-service auth duplication without implementing any changes. The aim is to reduce the current auth drift and move the merchant-service auth surface toward the shared auth contracts already used elsewhere in the repository.

## Current implementation map

### Merchant-service auth surface
- services/merchant-service/src/common/guards/jwt-auth.guard.ts
  - Local JWT verification path
  - Bearer token parsing and secret handling in the service
- services/merchant-service/src/common/guards/roles.guard.ts
  - Local RBAC evaluation using the shared role enum
- services/merchant-service/src/common/decorators/current-user.decorator.ts
  - Local decorator wrapper over the shared current-user contract
- services/merchant-service/src/common/decorators/roles.decorator.ts
  - Local metadata decorator for role-based access

### Shared auth contracts already available
- libs/auth/auth-contracts.ts
  - Shared auth capability contract
- libs/auth/current-user.ts
  - Shared current-user interface
- libs/auth/role-mapping.ts
  - Shared role mapping and role normalization
- src/common/guards/jwt-auth.guard.ts
  - Existing monolith-side guard implementation to use as reference
- src/common/guards/roles.guard.ts
  - Existing monolith-side role enforcement to use as reference
- src/common/decorators/current-user.decorator.ts
  - Existing monolith-side current-user decorator
- src/common/decorators/roles.decorator.ts
  - Existing monolith-side roles decorator

## Target shared implementation map

### Target direction
1. Use the shared `libs/auth/` contracts as the canonical auth surface.
2. Keep merchant-service auth logic as thin adapters over the shared contract surface.
3. Avoid independent auth logic in the merchant-service pilot once the alignment path is approved.

### Proposed target ownership
- JWT verification: shared auth contract path
- Role evaluation: shared role contract path
- Current-user extraction: shared `CurrentUser` interface
- Metadata-based roles: shared decorator pattern

## Files to delete / replace

### Files to replace or consolidate
- services/merchant-service/src/common/guards/jwt-auth.guard.ts
  - Replace with shared auth contract usage
- services/merchant-service/src/common/guards/roles.guard.ts
  - Replace with shared role enforcement path
- services/merchant-service/src/common/decorators/current-user.decorator.ts
  - Replace with shared current-user contract usage
- services/merchant-service/src/common/decorators/roles.decorator.ts
  - Replace with shared roles metadata approach

### Files to keep as references
- libs/auth/auth-contracts.ts
- libs/auth/current-user.ts
- libs/auth/role-mapping.ts
- src/common/guards/jwt-auth.guard.ts
- src/common/guards/roles.guard.ts
- src/common/decorators/current-user.decorator.ts
- src/common/decorators/roles.decorator.ts

## Migration sequence

1. Confirm the shared auth contract is the canonical implementation path.
2. Refactor the merchant-service auth guards/decorators to delegate to the shared contract rather than duplicate logic.
3. Update imports and usage points for merchant-service controllers.
4. Re-run build and tests and confirm there are no auth regressions.

## Rollback strategy

If auth consolidation causes instability:
1. Restore the current merchant-service auth files from the existing review baseline.
2. Keep the gateway and merchant-service runtime path unchanged during rollback.
3. Re-verify with the existing build and test suite before continuing.

## Estimated effort

- Auth contract alignment review: Low
- Guard/decorator consolidation: Medium
- Verification and regression review: Low to Medium

## Expected outcome

This consolidation should reduce duplicated auth logic and improve the chance of a cleaner, more stable merchant-service boundary before cutover planning.

## Verification

Fresh verification run completed for this planning document:
- npm run build: passed
- npm test -- --runInBand: passed (2 test suites, 2 tests)
