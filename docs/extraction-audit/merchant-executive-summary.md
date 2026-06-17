# Merchant Executive Summary

## Current architecture

The platform remains a modular monolith with a hardened, independently deployable merchant-service. The approved core merchant cutover has been implemented behind reversible gateway configuration.

## Ownership model

The merchant-service owns core merchant profile provisioning, profile updates, location reads/writes, notification settings, and approved merchant lookups. The monolith remains owner for user identity, onboarding user-account creation, approval/status workflows, Merchant Products, offers, promotions, banners, reports, and analytics.

The merchant-service validates protected requests through shared auth contracts and exposes health for runtime validation. It must not publish merchant events during this phase.

## Routing model

Gateway merchant traffic now routes approved core merchant reads and writes to merchant-service when cutover flags are enabled. Unknown merchant routes, Merchant Products, marketplace-adjacent flows, and approval/status workflows remain routed to the monolith. Rollback is available by disabling merchant routing or setting owners back to monolith.

## Readiness status

- Auth migration: complete for the required shared-contract boundary.
- Merchant hardening: complete.
- Merchant pilot: complete.
- Merchant cutover readiness: complete.
- Merchant core read/write cutover implementation: complete for approved scope.
- Rollback, monitoring, deployment, scope, and approval package artifacts are prepared for formal review.

## Remaining risks

- Merchant Products could be incorrectly pulled into Merchant cutover scope.
- Out-of-scope write routes could be accidentally routed to merchant-service.
- Payload parity issues could appear during read-route transition.
- Monitoring or rollback gaps could delay recovery.

## Final recommendation

READY FOR CHANGE APPROVAL
