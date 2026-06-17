# Merchant Auth Remediation Review

## Objective

This document reviews the merchant-service auth surface and the shared auth contracts already available in the repository. It is a remediation-plan review only; no implementation changes are made.

## Scope reviewed
- services/merchant-service/src/common/guards/jwt-auth.guard.ts
- services/merchant-service/src/common/guards/roles.guard.ts
- services/merchant-service/src/common/decorators/current-user.decorator.ts
- services/merchant-service/src/common/decorators/roles.decorator.ts
- libs/auth/auth-contracts.ts
- libs/auth/current-user.ts
- libs/auth/role-mapping.ts
- libs/auth/roles.ts
- src/common/guards/jwt-auth.guard.ts
- src/common/guards/roles.guard.ts
- src/common/decorators/current-user.decorator.ts
- src/common/decorators/roles.decorator.ts

## Duplicated auth components

1. JWT validation logic is duplicated between the monolith guard path and the merchant-service guard path.
2. RBAC metadata and check logic are duplicated in the monolith and merchant-service implementations.
3. Current-user and role decorators are mirrored, even though the shared `libs/auth/current-user.ts` and `libs/auth/role-mapping.ts` contracts already exist.

## Target shared implementation

The target for remediation should be the shared auth contract surface under `libs/auth/`:
- `libs/auth/auth-contracts.ts` for the capability contract
- `libs/auth/current-user.ts` for the authenticated-user shape
- `libs/auth/role-mapping.ts` for consistent role handling

The merchant-service auth layer should consume these shared contracts rather than re-implement the same logic locally.

## Migration sequence

1. Freeze merchant-service auth behavior and classify current duplication.
2. Align merchant-service JWT and RBAC logic with the existing shared auth contracts used by the monolith.
3. Replace local merchant-service auth wrappers with shared contract usage.
4. Re-run build and tests before any extraction expansion.

## Rollback strategy

If migration introduces instability:
1. Revert merchant-service auth changes to the current guarded pilot implementation.
2. Keep the gateway and merchant-service runtime path unchanged during rollback.
3. Re-run build and tests to confirm the fallback baseline.

## Effort estimate

- Analysis and contract alignment: Low
- Guard/decorator consolidation: Medium
- Validation and regression verification: Low to Medium

## Final verdict

NEEDS_REFACTOR

## Verification

Fresh verification run completed for this review:
- npm run build: passed
- npm test -- --runInBand: passed (2 test suites, 2 tests)
