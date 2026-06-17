# Merchant Production Approval Package

## Readiness findings

- Merchant-service is read-only.
- Monolith remains merchant write owner.
- Gateway default merchant routing remains monolith-targeted.
- Merchant-service is independently deployable.
- Regression tests protect the no-write and no-event boundaries.

## Execution review findings

- Execution may proceed only as a reviewed read-route transition.
- Unknown merchant routes and all write routes must remain on monolith.
- Merchant Products are excluded.

## Rollback readiness

- Rollback path is monolith routing.
- Rollback does not require database reversal.
- Rollback can be validated through monolith merchant profile and location routes.

## Monitoring readiness

- Health, error-rate, latency, route-target, parity, auth failure, and event-emission monitoring are required.
- Rollback thresholds are explicit.

## Deployment readiness

- Merchant-service has independent runtime wiring.
- Monolith remains active.
- Gateway remains the routing control point.
- Merchant-service does not need to become write owner to enter change approval.

## Scope validation

- In scope: approved merchant read surface.
- Out of scope: Merchant Products, inventory, offers, promotions, banners, reports, analytics, onboarding, approval workflow, and notification writes.

## Major risks

- Accidental routing of writes to merchant-service.
- Merchant Products incorrectly included in cutover.
- Payload parity mismatch on merchant profile/location reads.
- Monitoring gaps delaying rollback.
- Treating change approval as production ownership transfer.

## Assumptions

- Current hardening state remains unchanged before approval discussion.
- Merchant-service remains read-only.
- Gateway defaults remain monolith-targeted.
- Monolith remains available for rollback.
- Merchant Products require separate ownership approval.

## Approval conditions

- Build passes.
- Tests pass.
- Monitoring is active.
- Rollback path is validated.
- Scope is formally accepted.
- Business and technical owners approve read-route-only cutover execution.

## Decision

READY FOR CHANGE APPROVAL
