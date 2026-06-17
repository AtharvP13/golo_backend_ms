# Contract Adoption Audit

## Objective

This audit captures the current contract-adoption state of the auth/users foundation during the Platform Foundation Phase. The goal is to make shared contracts the source of truth before any future Auth Service extraction, without extracting any service in this phase.

## Audit outcome

Contract adoption has improved, but the auth boundary is still not extraction-ready.

The repository now has a measurable shared-contract foundation in place, and the production auth path has started consuming those shared types. However, the monolith still owns the full auth runtime, session behavior, and domain coupling, so this remains a foundation-stage readiness review rather than a service-extraction checkpoint.

---

## What changed in the current sprint

### 1. Shared auth contracts are now referenced in the production auth path
The following areas now align with the shared contract foundation under libs/auth and libs/contracts:

- src/users/dto/user-response.dto.ts
  - Implements the shared UserDto contract from libs/contracts/user/user.dto.ts.
- src/common/decorators/current-user.decorator.ts
  - Uses the shared CurrentUser contract shape from libs/auth/current-user.ts.
- src/users/strategies/jwt.strategy.ts
  - Uses shared JwtPayload / CurrentUser typing for authentication and request context.
- src/users/users.service.ts
  - Uses the shared JwtPayload contract for login, social auth, and refresh-token token generation.

This is the key contract-adoption step that was still missing before the current sprint.

### 2. Shared contracts are now part of the runtime typing surface
The current auth runtime now uses shared interfaces for:

- JWT identity payloads
- authenticated user context
- user response structure

This materially reduces the number of local auth-only type definitions that would otherwise have to be duplicated in a future extraction boundary.

---

## What still remains local

The adoption work is real, but not yet complete.

### Remaining local auth contract surfaces
The following pieces are still monolith-local and therefore still represent the current dependency boundary:

- Login / register / social-auth DTOs in src/users/dto/
- UsersService business logic, model access, and session handling
- JWT guard and strategy wiring in src/common/guards/ and src/users/strategies/
- Kafka, Redis, Ads, Payment, and notification coupling inside current auth flows

These are not blockers for the foundation phase, but they are still the main reasons the current auth domain is not yet independently extraction-ready.

---

## Findings

### Contract adoption status
Status: Partial but meaningful improvement.

The shared auth/contract libraries are no longer only documentation artifacts. They are now part of the runtime typing surface used by the auth path.

### Readiness conclusion
Status: Foundation is better aligned, but Auth Service extraction is still not yet appropriate.

The main reason is architectural, not type-level:
- the auth logic is still embedded in the Users module,
- session data and user identity are still owned by the monolith,
- and cross-domain coupling to Ads / Kafka / Redis / payments remains part of the current runtime.

---

## Verification performed

The following checks were run during this phase:

1. Jest suite
   - npm test -- --runInBand
   - Result: 2 test suites passed, 2 tests passed

2. Production build
   - npm run build
   - Result: completed successfully

3. Gateway runtime health
   - npm run gateway:start
   - curl http://localhost:3100/health
   - Result: gateway responded with live health details; the monolith dependency remained unhealthy because the main app was not running in that check, which is consistent with the current platform setup

These checks confirm that the contract-adoption changes are stable enough for the foundation phase and do not break the current monolith/gateway path.

---

## Readiness score

### Contract adoption readiness: 6/10

Breakdown:
- Shared-contract usage in production auth path: 7/10
- Contract completeness for future extraction: 5/10
- Dependency isolation from monolith-owned runtime: 3/10
- Operational independence: 2/10

### Verdict
The shared contract layer is now a real part of the auth foundation, which is the right next step before any extraction work. However, the domain is still not yet safe to extract because contract usage alone does not remove the current runtime and ownership coupling.

---

## Recommended next step

Continue the foundation phase with contract hygiene and dependency isolation, but do not extract services yet. The next milestone should be:

1. keep shared contracts as the source of truth for auth/user DTOs and payload typing,
2. reduce monolith-local auth coupling where practical,
3. re-run this readiness review before any Auth Service extraction attempt.
