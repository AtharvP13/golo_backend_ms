# Merchant Scope Validation

## In scope

### Merchant profile

- Approved only for read-only merchant profile surface.
- Writes remain monolith-owned.

### Merchant location

- Approved only for read-only location retrieval.
- Location updates remain monolith-owned.

### Merchant lookup

- Approved for read-only merchant lookup and nearby merchant lookup.
- Search or marketplace ranking behavior outside the approved read surface remains out of scope.

### Approved merchant read surface

- Public merchant profile reads.
- Public merchant store-location reads.
- Protected merchant store-location reads.
- Nearby merchant reads.
- Merchant-service health.

## Out of scope

- Merchant Products.
- Inventory.
- Offers.
- Promotions.
- Banners.
- Reports.
- Analytics.
- Onboarding.
- Approval workflow.
- Notification writes.

## Scope controls

- Unknown merchant routes remain monolith-routed.
- Write methods remain monolith-routed.
- Merchant Products require explicit ownership approval before any routing change.
- Dashboard and analytics remain monolith-owned.

## Decision

SCOPE VALIDATED
