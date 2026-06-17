# Merchant Cutover Execution Review

## Cutover preconditions

- Merchant Cutover Plan has been reviewed and approved.
- Merchant-service remains read-only.
- Monolith remains merchant write owner.
- Merchant Products remain out of scope.
- Gateway default merchant routing remains monolith-targeted before the execution window.
- Rollback path to monolith routing is validated before any transition.
- Build and test verification pass before execution approval.

## Deployment validation

- Monolith is deployed and healthy.
- Merchant-service is deployed independently and healthy.
- Gateway is deployed with current default routing behavior.
- Auth service, if active in the target environment, is healthy and JWT-compatible.
- Required environment variables are present for monolith, gateway, and merchant-service.

## Routing transition review

- Transition may include only approved read-only merchant endpoints.
- All write methods and unknown merchant routes must remain on the monolith.
- Merchant Products, dashboard, offers, promotions, banners, reports, analytics, onboarding, approval workflow, and notification writes must remain monolith-routed.
- Routing transition must be reversible without application redeploy.

## Rollback validation

- Rollback must return all `/api/merchant/*` traffic to the monolith.
- Rollback must be validated before transition begins.
- Rollback must not require database migration reversal.
- Merchant-service can remain running after rollback for diagnostics, provided production traffic is removed.

## Monitoring requirements

- Gateway route-target monitoring for merchant requests.
- Merchant-service health, latency, and 5xx dashboards.
- Monolith merchant-route health, latency, and 5xx dashboards.
- Alerting for merchant-service write attempts or unexpected event emission.
- Payload parity sampling for approved read routes.

## Failure scenarios

- Merchant-service health failure.
- Gateway routes write traffic to merchant-service.
- Merchant Products traffic reaches merchant-service.
- Merchant read payload parity drops below threshold.
- Merchant read latency or error rate exceeds rollback thresholds.
- Auth failures increase after routing transition.

## Final decision

APPROVED FOR CUTOVER EXECUTION REVIEW
