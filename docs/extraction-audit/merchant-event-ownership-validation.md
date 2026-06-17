# Merchant Event Ownership Validation

## Scope
This validation covers the merchant event contracts currently defined under libs/events/v1:
- MerchantCreatedEventV1
- MerchantUpdatedEventV1
- MerchantSuspendedEventV1

The related write-path implementation is in services/merchant-service/src/merchant.service.ts, and the runtime request path remains anchored to the monolith in services/gateway/src/gateway.controller.ts.

## 1. Event producer ownership
- The merchant-service pilot publishes merchant-created.v1, merchant-updated.v1, and merchant-suspended.v1 events from its write path in services/merchant-service/src/merchant.service.ts.
- Those write paths are still present in the pilot service, but the runtime guard in the same file rejects write operations by default unless MERCHANT_SERVICE_ALLOW_WRITE is explicitly enabled.
- This keeps the merchant-service pilot in an opt-in, read-focused role while the monolith remains the merchant write owner during readiness approval.

## 2. Event consumer ownership
- No dedicated merchant event consumer implementation was found in this workspace for merchant.created.v1, merchant.updated.v1, or merchant.suspended.v1.
- The current repository evidence therefore shows producer-side event publishing only; consumer ownership is not delegated to a separate service in this approval scope.
- That means the current readiness decision is based on producer gating and ownership clarity rather than a live downstream consumer contract.

## 3. Source-of-truth boundaries
- The monolith remains the authoritative merchant write owner for the current hardening phase.
- The merchant-service pilot is read-focused and write-blocked unless the explicit allow-write flag is turned on for an approved pilot scenario.
- The gateway still routes merchant traffic to the monolith target path rather than to the merchant-service pilot, which preserves the current runtime boundary and avoids an implicit ownership handoff.

## 4. Dual-write / distributed-monolith risk
- There is no evidence of a dual-write path being enabled in the current runtime path.
- The default-deny write guard prevents merchant-service writes from becoming an always-on source of truth.
- Event publication remains gated behind the same explicit opt-in path, which prevents the pilot from acting as a parallel merchant write authority during production-readiness review.

## Readiness conclusion
The event ownership picture is now clear for this sprint:
- producer ownership is explicit and gated,
- consumer ownership is not present as a separate runtime dependency in this repo,
- the monolith remains the merchant write owner,
- and there is no active dual-write path in the current approval scope.
