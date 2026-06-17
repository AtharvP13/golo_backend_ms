# Merchant Auth Alignment Review

## Scope

This document is a static review of merchant-service authentication and authorization components versus the existing shared auth contracts in the monolith. No implementation changes were made.

## Current implementation under review

### Merchant service
- services/merchant-service/src/common/guards/jwt-auth.guard.ts
- services/merchant-service/src/common/guards/roles.guard.ts
- services/merchant-service/src/common/decorators/current-user.decorator.ts
- services/merchant-service/src/common/decorators/roles.decorator.ts

### Shared auth contracts already present in the repository
- libs/auth/auth-contracts.ts
- libs/auth/current-user.ts
- libs/auth/role-mapping.ts
- libs/auth/roles.ts
- src/common/guards/jwt-auth.guard.ts
- src/common/guards/roles.guard.ts
- src/common/decorators/current-user.decorator.ts
- src/common/decorators/roles.decorator.ts

## Comparison summary

| Area | Current monolith/shared pattern | Merchant-service local pattern | Assessment |
| --- | --- | --- | --- |
| JWT validation | Uses shared auth contracts and the shared `CurrentUser` interface from `libs/auth/current-user.ts` | Reimplements Bearer token verification in the merchant service with its own guard | Duplicated JWT logic present |
| RBAC | Uses `RolesGuard` and `Roles` metadata in the monolith path | Uses its own local `RolesGuard` and `Roles` decorator | Duplicated RBAC logic present |
| Current user extraction | Uses the shared `CurrentUser` contract | Uses a local decorator that wraps the same shared interface | Duplicated decorator wiring present |
| Role contracts | Uses `libs/auth/role-mapping.ts` and `UserRole` mapping | Uses the same shared role mapping contract in its guard/decorator imports | Partial alignment, but still locally implemented |

## Duplication analysis

### 1. Duplicated JWT logic
The merchant-service guard verifies the JWT itself instead of delegating to the existing shared guard contract. The monolith already exposes shared auth contracts and a shared `CurrentUser` type via the `libs/auth/` package. The merchant-service implementation therefore duplicates the authentication concern even though the contract surface already exists.

### 2. Duplicated RBAC logic
The merchant-service role guard mirrors the same decorator/metadata pattern used in the monolith. The role enum is imported from the shared `libs/auth/role-mapping.ts`, which is positive, but the enforcement logic remains a local copy of the same pattern rather than a single shared implementation.

### 3. Duplicated decorators
The merchant-service `CurrentUser` and `Roles` decorators are thin wrappers around shared auth contracts, but they are still local copies of the monolith’s decorator approach. This creates a maintenance path where the same auth semantics exist in more than one place.

## Recommended shared contract / alignment path

Recommended direction for future hardening:
1. Standardize on the existing shared contracts under `libs/auth/` as the canonical auth surface.
2. Reuse the shared `CurrentUser` interface and `UserRole` mapping in all service-side guards/decorators.
3. Keep the merchant-service guard logic minimal and delegate to the same shared auth contracts used by the monolith.
4. Treat the merchant-service auth layer as a consumer of the shared contract, not a second implementation.

### Suggested contract alignment
- Reuse `libs/auth/auth-contracts.ts` as the common capability contract for JWT validation and user lookup.
- Reuse `libs/auth/current-user.ts` for request-user shape.
- Reuse `libs/auth/role-mapping.ts` for role normalization and role checks.
- Use the existing monolith guard/decorator conventions as the reference implementation until a dedicated shared package is created.

## Migration path (review only)

1. Audit the current merchant-service auth components against the shared `libs/auth/` surface.
2. Consolidate duplicate JWT validation and RBAC enforcement into the shared auth contract path.
3. Remove local guard/decorator duplication from the merchant-service after the contract is approved.
4. Re-verify with build and tests before any extraction expansion.

## Risk assessment

- Duplicate auth logic: Medium risk
- Local auth implementations that should be shared: High risk for future extraction drift
- Current pilot state: Acceptable for review, not yet production-ready as a canonical auth model

## Verdict

NEEDS_REFACTOR_BEFORE_EXTRACTION

## Verification

Fresh verification run completed for this review:
- npm run build: passed
- npm test -- --runInBand: passed (2 test suites, 2 tests)
