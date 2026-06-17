# Merchant Hardening Review

## Scope and method

This review is limited to static architecture assessment of the current merchant hardening path. No code changes were made.

Note: the review prompt references root-level paths such as `services/merchant-service/src/jwt-auth.guard.ts`, but the current checkout contains the live implementation under `services/merchant-service/src/common/guards/` and `services/merchant-service/src/common/decorators/`. The review below uses the real file locations present in this workspace.

### Search results used for classification
- Direct gateway-to-service route logic is present in `services/gateway/src/gateway.controller.ts` via `MERCHANT_SERVICE_URL` and `transport.request(...)`.
- The merchant-service itself uses local Mongoose writes in `services/merchant-service/src/merchant.service.ts` and the monolith still owns merchant profile writes in `src/users/users.service.ts`.
- No direct `fetch(...)` or `axios(...)` call chain from the monolith to the merchant service was found in the reviewed runtime path; the coupling is realized through the gateway proxy layer.

---

## File-by-file review

### 1. services/merchant-service/src/common/guards/jwt-auth.guard.ts
- Summary: Local JWT verification logic in the merchant service.
- Findings:
  - This guard implements its own Bearer-token verification and secret handling in the service instead of reusing an existing shared auth library.
  - It is not a direct HTTP dependency, but it is local auth logic that duplicates the monolith’s authentication concerns.
- Classification: NEEDS REFACTOR
- Risk level: Medium
- Recommendation: Keep the guard only as an interim pilot artifact; standardize JWT/auth enforcement through shared contracts or a shared auth library before extraction proceeds.

### 2. services/merchant-service/src/common/guards/roles.guard.ts
- Summary: Role enforcement for merchant-service endpoints.
- Findings:
  - The guard uses the shared role-mapping contract from `libs/auth/role-mapping.ts`, which is positive.
  - The enforcement pattern still lives locally in the pilot service and should be treated as part of the shared auth surface rather than an independent implementation.
- Classification: NEEDS REFACTOR
- Risk level: Medium
- Recommendation: Acceptable for a pilot, but it should be reviewed for consolidation with shared auth primitives before any broader extraction.

### 3. services/merchant-service/src/common/decorators/current-user.decorator.ts
- Summary: Thin decorator mapping the request user into the service layer.
- Findings:
  - This file is a simple wrapper around the shared `libs/auth/current-user` contract.
  - It does not introduce additional ownership or runtime coupling.
- Classification: SAFE
- Risk level: Low
- Recommendation: Keep as-is for the pilot; no immediate hardening concern.

### 4. services/merchant-service/src/common/decorators/roles.decorator.ts
- Summary: Small metadata decorator for role-based access control.
- Findings:
  - This file relies on the shared `UserRole` contract from `libs/auth/role-mapping.ts`.
  - It adds no new coupling beyond the pilot service’s own controller guard pattern.
- Classification: SAFE
- Risk level: Low
- Recommendation: No action required in this review phase.

### 5. services/merchant-service/src/merchant.service.ts
- Summary: Merchant domain service with persistence, event publishing, and profile-management logic.
- Findings:
  - The service uses local Mongoose models and publishes merchant events through the Kafka abstraction.
  - It does not contain direct `fetch`/`axios` calls to the monolith, but it is still a separate runtime owner for merchant data and therefore must be treated as part of the extraction boundary.
  - The presence of local writes and event publication confirms that ownership boundaries are still being tested rather than fully finalized.
- Classification: NEEDS REFACTOR
- Risk level: Medium
- Recommendation: Treat this service as a pilot artifact only; do not expand extraction responsibilities until boundary ownership and event semantics are approved.

### 6. src/users/users.service.ts
- Summary: Monolith-side user and merchant profile logic.
- Findings:
  - This file is still the authoritative monolith path for merchant profile creation and related merchant data access, using the monolith’s own `merchantModel` collection.
  - It does not contain evidence of direct monolith-to-merchant-service HTTP calls in the current reviewed path.
  - The existing merchant writes here are consistent with the monolith remaining the source of truth for the current phase.
- Classification: SAFE
- Risk level: Low
- Recommendation: Preserve this as the monolith-owned path until cutover is formally approved.

### 7. services/gateway/src/gateway.controller.ts
- Summary: Gateway proxy that routes `/api/merchant/*` to `MERCHANT_SERVICE_URL`.
- Findings:
  - This is the clearest runtime coupling in the current hardening path: the gateway (part of the monolith-facing platform layer) forwards merchant traffic to the merchant service over HTTP.
  - The use of `transport.request(...)` and `MERCHANT_SERVICE_URL` creates an operational dependency on the pilot service and a distributed-monolith risk when the monolith is expected to remain the source of truth.
  - This is the strongest evidence that the current merchant hardening path is not yet safe to continue without review and approval.
- Classification: SHOULD BE REVERTED
- Risk level: High
- Recommendation: Revert or gate this routing behavior until the ownership model and extraction cutover plan are approved.

---

## Cross-cutting observations

1. Duplicated auth logic exists at the service level, even though the merchant service already consumes shared auth contracts in some places.
2. The monolith still owns merchant data in `src/users/users.service.ts`, which is consistent with the current phase, but the gateway proxy introduces the real runtime coupling to the pilot service.
3. No direct monolith-to-merchant-service `fetch`/`axios` path was found in the reviewed code, but the gateway proxy is itself a monolith-to-service dependency and therefore still qualifies as a distributed-monolith risk.
4. The prompt’s referenced root-level files are not present in this checkout; the review uses the actual active merchant-service paths under `services/merchant-service/src/common/`.

---

## Classification table

| File | Classification | Reason |
| --- | --- | --- |
| services/merchant-service/src/common/guards/jwt-auth.guard.ts | NEEDS REFACTOR | Local JWT enforcement duplicates auth concerns and should be standardized through shared auth primitives before extraction expands. |
| services/merchant-service/src/common/guards/roles.guard.ts | NEEDS REFACTOR | Role policy is local to the pilot service and should be aligned with shared auth contracts before broad extraction. |
| services/merchant-service/src/common/decorators/current-user.decorator.ts | SAFE | Thin wrapper around the shared current-user contract with no ownership or runtime coupling. |
| services/merchant-service/src/common/decorators/roles.decorator.ts | SAFE | Uses the shared role contract and does not introduce additional coupling. |
| services/merchant-service/src/merchant.service.ts | NEEDS REFACTOR | Pilot ownership and event publishing are active, but this is still a boundary-sensitive service that must not be treated as fully approved for extraction. |
| src/users/users.service.ts | SAFE | The monolith still owns and writes merchant records locally; no direct HTTP coupling to the merchant service was found in this path. |
| services/gateway/src/gateway.controller.ts | SHOULD BE REVERTED | The gateway directly routes merchant traffic to the pilot service over HTTP, creating a distributed-monolith dependency. |

---

## Overall Recommendation

REVERT CHANGES BEFORE CONTINUING

---

## Verification

Build verification:
- `npm run build` completed successfully.

Test verification:
- `npm test -- --runInBand` completed successfully.
- Result: 2 test suites passed, 2 tests passed.

The verification results above were captured during this review and are included without changing implementation behavior.
