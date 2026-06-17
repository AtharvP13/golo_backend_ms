# Auth Client Adoption Audit

## Objective

This audit verifies how far the current monolith is from the auth-client target: future services should not depend on UsersModule, JwtStrategy, or the local auth guard stack for authentication.

## Scope reviewed

The following auth-related surfaces were checked in the current repository:

- UsersModule and UsersService
- JwtAuthGuard
- JwtStrategy
- CurrentUser decorator
- PassportModule usage
- Gateway forwarding behavior

## Findings

### 1. Monolith bootstrap still imports UsersModule directly

File: src/app.module.ts

Classification: Needs Contract

Why:
- The monolith app still wires UsersModule into the root application for the current auth/user domain.
- This is acceptable for the current monolith phase, but it is the main dependency that future services must avoid.

### 2. Payments service still imports the monolith JWT strategy directly

File: services/payments-service/src/app.module.ts

Classification: Needs Auth Client

Why:
- The payments-side runtime is still coupled to the monolith-owned JwtStrategy implementation instead of the shared auth contract or an auth-client abstraction.
- This is the clearest example of the future-risk path that must be replaced before the auth boundary is considered production-ready.

### 3. Protected controllers still use JwtAuthGuard and CurrentUser directly

Representative files:
- src/ads/ads.controller.ts
- src/products/products.controller.ts
- src/payments/payments.controller.ts
- src/chats/chats.controller.ts

Classification: Safe (for now)

Why:
- These are the current monolith controllers that rely on the existing guard stack.
- They are not the auth-service dependency problem by themselves, but they are the places that should eventually consume shared auth contracts and an auth-client adapter instead of local auth wiring.

### 4. JwtAuthGuard is now aligned to shared auth contracts

File: src/common/guards/jwt-auth.guard.ts

Classification: Needs Contract

Why:
- The guard now implements the shared AuthContracts interface and uses shared CurrentUser/JwtPayload typing.
- This is good hardening, but it is still monolith-owned runtime logic rather than an extracted auth boundary.

### 5. CurrentUser decorator should remain a thin adapter for the monolith

File: src/common/decorators/current-user.decorator.ts

Classification: Safe

Why:
- This remains a local adapter for the current request context.
- It is not itself a dependency on UsersModule, but it should be treated as an integration layer until the auth client replaces direct guard coupling.

## Summary table

| Surface | Classification | Reason |
|---|---|---|
| src/app.module.ts -> UsersModule | Needs Contract | Root app still boots the monolith auth domain directly. |
| services/payments-service/src/app.module.ts -> JwtStrategy / PassportModule | Needs Auth Client | Future service should not import monolith auth strategy logic. |
| Protected controllers using JwtAuthGuard / CurrentUser | Safe | Current monolith controllers still depend on the existing guard stack. |
| src/common/guards/jwt-auth.guard.ts | Needs Contract | Shared contract adoption is complete, but the guard is still monolith-owned. |
| src/common/decorators/current-user.decorator.ts | Safe | Thin adapter for request context; not a direct UsersModule dependency. |

## Adoption conclusion

The current monolith is partially hardened, but the important future-risk path is still the direct import of monolith auth strategy logic from non-auth services. The auth-client foundation is now the correct next abstraction layer to remove those imports.
