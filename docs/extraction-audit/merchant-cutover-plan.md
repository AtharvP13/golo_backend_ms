# Merchant Cutover Plan

## 1. Current State

### Current merchant ownership model

- The merchant-service is the owner for core merchant profile provisioning, profile updates, location updates, notification settings, and approved merchant reads.
- The monolith remains owner for user identity, merchant onboarding user-account creation, status/moderation, merchant products, promotions, reports, and dashboard aggregation.
- The merchant-service must not publish merchant events during this cutover phase.

### Current gateway routing model

- Approved merchant core traffic routes to merchant-service when `MERCHANT_ROUTING_ENABLED=true`, `MERCHANT_READ_OWNER=merchant-service`, and `MERCHANT_WRITE_OWNER=merchant-service`.
- Unknown merchant routes, Merchant Products, dashboard, offers, promotions, banners, reports, analytics, onboarding user-account creation, and approval workflows remain routed to the monolith.
- Rollback is available by setting `MERCHANT_ROUTING_ENABLED=false` or `MERCHANT_READ_OWNER=monolith`.

### Current merchant-service responsibilities

- Serve and own core merchant profile and location data from merchant-owned merchant records.
- Own core merchant profile provisioning, profile update, location update, and notification-setting update operations.
- Validate protected read requests using shared auth contracts.
- Expose a health endpoint for independent runtime validation.
- Avoid direct User/Review collection ownership, event publishing, and out-of-scope write endpoints.

### Current readiness status

- Build passing.
- Tests passing.
- Merchant-service read-only boundary is regression-tested.
- Merchant-service can run independently.
- Gateway routing transition is implemented for approved core merchant endpoints.
- Status: core merchant cutover implemented; Merchant Products and marketplace-adjacent domains remain out of scope.

## 2. Scope Definition

### In scope for Merchant Cutover

- Read-only merchant profile routes.
- Read-only merchant store-location routes.
- Read-only nearby merchant lookup routes.
- Merchant-service health validation.
- Gateway read-route transition for approved merchant read endpoints only.
- Runtime monitoring and rollback validation for read traffic.

### Out of scope for Merchant Cutover

- Merchant onboarding and registration.
- Merchant Products writes.
- Merchant approval, suspension, banning, KYC, or status changes.
- Merchant event publishing.
- Merchant dashboard analytics.
- Merchant offers, banners, promotions, payments, reports, and moderation flows.
- Full marketplace ownership transfer.

### Merchant Products Scope Decision

Merchant Products are out of scope unless explicitly approved as Merchant-owned.

The current merchant products flow remains monolith-owned because it includes inventory writes, cache invalidation, product lifecycle changes, product events, and likely coupling to offers, promotions, search, and orders. It must be handled as a separate extraction stream or kept in the monolith until ownership is formally decided.

## 3. Cutover Sequence

1. Confirm merchant-service is the core merchant write owner and monolith remains owner for out-of-scope merchant domains.
2. Deploy current monolith version.
3. Deploy merchant-service with approved core merchant read/write runtime configuration.
4. Confirm merchant-service health endpoint is reachable.
5. Confirm gateway routes approved core merchant traffic to merchant-service and out-of-scope merchant traffic to the monolith.
6. Run parity checks between monolith baseline and merchant-service core merchant routes.
7. Enable transition routing for approved core merchant routes only.
8. Monitor error rate, latency, and payload parity.
9. Validate frontend merchant profile, store location, and nearby merchant views.
10. Keep rollback checkpoint active for the full observation window.
11. Approve or reject promotion to steady-state routing after validation.

Rollback checkpoints:

- Before gateway config change.
- Immediately after gateway config change.
- After first live read-route validation.
- After observation window.

## 4. Deployment Order

1. Database and shared infrastructure.
2. Monolith.
3. Auth service, if active in the environment.
4. Merchant-service.
5. Gateway with unchanged default merchant routing.
6. Gateway config update for approved read-only transition routing, only after validation approval.
7. Monitoring and alerting configuration.

## 5. Required Feature Flags / Config Switches

Document only. Do not implement in this plan.

- `MERCHANT_ROUTING_ENABLED`: enables gateway transition routing for approved merchant read endpoints.
- `MERCHANT_READ_OWNER`: declares the current merchant read owner, expected values `monolith` or `merchant-service`.
- `MERCHANT_WRITE_OWNER`: declares the current core merchant write owner, expected value is `merchant-service`.
- `MERCHANT_PRODUCTS_OWNER`: declares product ownership, expected value remains `monolith` unless separately approved.
- `MERCHANT_CUTOVER_ROLLBACK_ENABLED`: keeps rollback path active during transition.

## 6. Gateway Routing Changes

### Current routing

- Approved core merchant routes route to merchant-service when cutover flags are enabled.
- Out-of-scope merchant routes route to the monolith.

### Target routing

- Approved merchant routes route to merchant-service:
  - public merchant profile reads
  - public merchant store-location reads
  - protected merchant store-location reads
  - nearby merchant reads
  - merchant lookup reads
  - merchant-service health
- Approved core merchant write routes route to merchant-service:
  - merchant profile update
  - merchant store-location update
  - merchant notification settings update
  - merchant internal profile provisioning
- Out-of-scope write routes remain routed to the monolith.

### Transition routing

- Route only explicitly approved core merchant endpoints to merchant-service.
- Leave all unknown merchant routes on the monolith.
- Leave all out-of-scope write methods on the monolith.
- Keep a config-controlled rollback to monolith routing.

## 7. Validation Checklist

### Pre-cutover

- `npm run build` passes.
- `npm test -- --runInBand` passes.
- Merchant-service health endpoint returns `200`.
- Gateway routes approved core merchant traffic to merchant-service when cutover flags are enabled.
- Merchant-service has only approved core merchant write endpoints.
- Merchant-service has no event publishing.
- Merchant Products are confirmed out of scope.

### Cutover

- Apply gateway read-route transition config.
- Validate health checks for monolith, gateway, auth, and merchant-service.
- Validate public merchant profile route.
- Validate public merchant store-location route.
- Validate protected merchant store-location route.
- Validate nearby merchant route.
- Validate core merchant write routes reach merchant-service.
- Validate Merchant Products and out-of-scope write routes still reach monolith.
- Confirm no out-of-scope merchant-service write logs or event operations.

### Post-cutover

- Compare sampled payloads against monolith baseline.
- Monitor error rate and latency.
- Confirm frontend merchant profile/location flows.
- Confirm no product, offer, banner, dashboard, or admin merchant flows were routed to merchant-service.
- Keep rollback ready until observation window closes.

## 8. Success Metrics

- Merchant-service health check success rate: 99.9% or higher.
- Gateway 5xx rate for merchant read routes: below 1%.
- Merchant read p95 latency: no worse than 25% above monolith baseline.
- Merchant lookup parity: 99% or higher for sampled read payloads.
- Core write-route routing accuracy: 100% route to merchant-service.
- Out-of-scope write-route routing accuracy: 100% remain on monolith.
- Event publishing from merchant-service: 0 merchant events.
- Merchant Products routed to merchant-service: 0 requests.

## 9. Failure Thresholds

Rollback is required if any threshold is met:

- Merchant read 5xx rate reaches 1% or higher for 5 consecutive minutes.
- Merchant read p95 latency exceeds 2x monolith baseline for 5 consecutive minutes.
- Any out-of-scope merchant write route reaches merchant-service.
- Any merchant event is emitted by merchant-service.
- Merchant Products traffic reaches merchant-service.
- Payload parity for sampled merchant reads drops below 99%.
- Merchant-service health check fails for 3 consecutive checks.
- Authentication failures increase by 2x baseline after transition routing.

## 10. Rollback Plan

1. Disable merchant read transition routing.
2. Route all `/api/merchant/*` traffic back to the monolith.
3. Confirm gateway config is active.
4. Validate public merchant profile through monolith.
5. Validate merchant store-location fallback through monolith.
6. Confirm merchant-service receives no production traffic.
7. Keep merchant-service running for diagnostics or stop it if it causes operational noise.
8. Capture logs, metrics, and failed parity samples.
9. Do not retry cutover until the failure cause is fixed and revalidated.

## 11. Go / No-Go Criteria

### Go criteria

- Build passes.
- Tests pass.
- Merchant-service health passes.
- Read-only regression tests pass.
- Gateway default routing remains monolith before transition approval.
- Merchant Products are explicitly out of scope.
- Rollback switch is verified.
- Monitoring dashboards and alerts are active.
- Business owner approves read-route-only cutover.

### No-Go criteria

- Any out-of-scope merchant write ownership transfer is requested as part of this cutover.
- Any Merchant Products route is included without explicit ownership approval.
- Merchant-service emits events.
- Gateway cannot route reads back to monolith quickly.
- Payload parity is not validated.
- Health, latency, or error-rate monitoring is missing.
