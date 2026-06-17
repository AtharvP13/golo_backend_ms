# Gateway Boundary Review

## Scope

This review assesses the gateway path in services/gateway/src/gateway.controller.ts for routing responsibility, ownership leakage, and write-path risk. No implementation changes were made.

## Merchant routes currently proxied

The gateway uses a wildcard proxy at @All('*') and selects the target based on URL prefix:

1. /api/merchant/*
   - Routed to MERCHANT_SERVICE_URL (default http://127.0.0.1:3102)
   - This is the merchant pilot route path.
2. /api/auth/*
   - Routed to the auth service when AUTH_SOURCE=service, otherwise rewritten to /users on the monolith.
3. Other /api/* paths
   - Routed to the monolith target base URL.

## Validation of gateway role

### Does the gateway only route requests?
- Mostly yes, because the controller forwards requests and returns upstream responses.
- It also adds headers, request IDs, and error handling, which is consistent with routing responsibility.

### Does the gateway contain business logic?
- No domain business logic was found in the current controller.
- The main logic is target selection and upstream proxying.

### Does the gateway contain ownership decisions?
- Partially yes. The target selection for /api/merchant/* encodes a service ownership decision because the gateway directly chooses the merchant-service runtime path.
- This is the boundary leak that creates distributed-monolith coupling.

### Does the gateway contain merchant write orchestration?
- No explicit merchant write orchestration logic was found in this controller.
- However, the proxy path makes merchant write traffic reachable through the merchant-service runtime, which is an ownership and write-path risk.

## Ownership leakage and write-path risk

- The gateway makes the merchant-service runtime part of the production request path for merchant traffic.
- Even though the gateway itself does not implement merchant business rules, it does enforce the runtime topology of the merchant domain.
- That is an ownership leak at the platform layer because the gateway is no longer just a neutral router.

## Classification

Classification: NEEDS REFACTOR

Reason:
- The gateway is not purely neutral for merchant traffic because it routes merchant requests to the service pilot runtime.
- It should not be treated as a fully safe boundary until the merchant-service ownership model and runtime dependency model are more mature.

## Verification

Fresh verification run completed for this audit:
- npm run build: passed
- npm test -- --runInBand: passed (3 test suites, 3 tests)
