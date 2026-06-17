# Merchant Runtime Dependency Audit

## Scope

This review examines the runtime dependency path between the monolith and the merchant service in the current checkout. No implementation changes were made.

### Files reviewed
- src/users/users.service.ts
- services/merchant-service/src/merchant.service.ts
- services/gateway/src/gateway.controller.ts

## Dependency search summary

Search terms reviewed:
- fetch(...)
- axios(...)
- http.request(...)
- https.request(...)
- MERCHANT_SERVICE_URL
- localhost:3102
- service-to-service HTTP calls
- fallback logic
- ownership violations

## Findings

### 1. Gateway proxy to merchant-service
- Evidence: services/gateway/src/gateway.controller.ts sets `merchantServiceBaseUrl = process.env.MERCHANT_SERVICE_URL || 'http://127.0.0.1:3102'` and uses `transport.request(...)` to forward `/api/merchant/*` traffic.
- Classification: SHOULD_REVERT
- Rationale: This is the clearest direct monolith-to-merchant-service runtime dependency in the current hardening path. It creates a distributed-monolith coupling through the platform gateway and should not be treated as safe until ownership and cutover rules are approved.

### 2. Monolith merchant writes in users.service.ts
- Evidence: src/users/users.service.ts uses its local `merchantModel` for merchant creation and merchant-profile access.
- Classification: SAFE
- Rationale: These are local monolith-owned writes and do not introduce an external HTTP dependency. The current code path still reflects the monolith as the local owner of merchant data.

### 3. Merchant-service persistence and event publishing
- Evidence: services/merchant-service/src/merchant.service.ts uses its own Mongoose models and Kafka publishing for merchant events.
- Classification: NEEDS_REFACTOR
- Rationale: The service is capable of independent merchant-domain operations, which is appropriate for a pilot but not yet safe as an approved extraction boundary. The risk is ownership and runtime autonomy, not a direct HTTP dependency from the monolith in this file itself.

### 4. Direct fetch/axios/http request calls from the monolith to the merchant service
- Evidence: No direct `fetch(...)`, `axios(...)`, `http.request(...)`, or `https.request(...)` chain from `src/users/users.service.ts` to the merchant service was found in the reviewed path.
- Classification: SAFE
- Rationale: The current runtime dependency is mediated by the gateway, not by direct HTTP calls inside the monolith service logic.

### 5. Fallback logic
- Evidence: No fallback branch that switches between monolith-local persistence and merchant-service HTTP was found in the reviewed files.
- Classification: SAFE
- Rationale: The current review did not identify a `try/catch` fallback path that would create split ownership in the monolith.

## Dependency matrix

| Dependency path | Evidence | Classification | Rationale |
| --- | --- | --- | --- |
| Monolith -> Merchant Service via gateway proxy | services/gateway/src/gateway.controller.ts | SHOULD_REVERT | Direct runtime coupling to pilot service over HTTP |
| Monolith-local merchant writes | src/users/users.service.ts | SAFE | Local monolith ownership; no direct runtime HTTP dependency |
| Merchant-service local writes/events | services/merchant-service/src/merchant.service.ts | NEEDS_REFACTOR | Pilot ownership is real, but not yet approved as a cutover boundary |
| Direct fetch/axios/http usage | No matches in reviewed files | SAFE | No direct service-to-service HTTP call chain was found in the reviewed logic |

## Overall dependency assessment

The only confirmed direct runtime dependency between the monolith and the merchant service in this checkout is the gateway routing path. The monolith still owns its local merchant writes, but the gateway makes the pilot service reachable at runtime and therefore creates the main distributed-monolith risk to address before further extraction.

## Verdict

REVERT_CHANGES_BEFORE_CONTINUING

## Verification

Fresh verification run completed for this review:
- npm run build: passed
- npm test -- --runInBand: passed (2 test suites, 2 tests)
