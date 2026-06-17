# Merchant Runtime Coupling Matrix

## Scope

This audit reviews all runtime-relevant references to merchant-service coupling in the current checkout. No implementation changes were made in this task.

## Dependency-map summary

| Caller | Target | Purpose | Operation | Classification | Notes |
| --- | --- | --- | --- | --- | --- |
| services/gateway/src/gateway.controller.ts | MERCHANT_SERVICE_URL (default http://127.0.0.1:3102) | Proxy /api/merchant/* traffic to the merchant-service pilot | Read + Write path (request forwarding and response handling) | REMOVE | This is the direct Monolith → Merchant Service runtime dependency in the current architecture. It is the main distributed-monolith coupling to audit. |
| scripts/verify-merchant.ts | MERCHANT_SERVICE_URL (runtime verification script) | Validate merchant-service health and route behavior | Read-only verification | KEEP | Tooling/validation code; not part of the production request path. |
| scripts/verify-merchant.js | MERCHANT_SERVICE_URL (runtime verification script) | Validate merchant-service health and route behavior | Read-only verification | KEEP | Same as the TypeScript verifier, used for operational validation only. |
| scripts/backfill-merchant-coordinates.js | NOMINATIM_BASE_URL via fetch(...) | External geocoding lookup for merchant coordinate backfill | Read-only | KEEP | This is an external third-party API call, not a Monolith → Merchant Service dependency. |
| src/payments/payments.service.ts | Razorpay payments.fetch(...) | Payment gateway integration | Read-only payment lookup | KEEP | Unrelated to merchant-service coupling; it is a third-party provider dependency. |

## Direct Monolith → Merchant Service runtime dependencies

The only direct production runtime dependency identified in the reviewed code path is the gateway proxy in services/gateway/src/gateway.controller.ts:

- Caller: GatewayController.proxy
- Target: merchantServiceBaseUrl = process.env.MERCHANT_SERVICE_URL || 'http://127.0.0.1:3102'
- Purpose: forward /api/merchant/* traffic to the merchant-service pilot
- Read vs Write: both request forwarding and response handling are involved; merchant write operations are reachable through this path

## Classification rationale

- REMOVE: The gateway merchant-service proxy path should be treated as the highest-risk runtime coupling because it creates an active service dependency from the platform path into the merchant-service pilot.
- KEEP: The other references are either verification tooling or external third-party calls and are not part of the Monolith → Merchant Service runtime coupling pattern.

## Key finding

The runtime coupling risk is concentrated in the gateway path, not in direct monolith service code. That means the distributed-monolith risk is operational and architectural rather than merely a local import problem.

## Verification

Fresh verification run completed for this audit:
- npm run build: passed
- npm test -- --runInBand: passed (3 test suites, 3 tests)
