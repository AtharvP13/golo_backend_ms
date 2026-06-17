# Merchant Rollback Readiness

## Rollback triggers

- Merchant read 5xx rate reaches the configured rollback threshold.
- Merchant read latency exceeds the configured rollback threshold.
- Merchant-service health fails repeatedly.
- Any merchant write route reaches merchant-service.
- Any Merchant Products route reaches merchant-service.
- Merchant-service emits merchant events.
- Payload parity fails for approved merchant read routes.
- Auth failures rise materially after routing transition.

## Rollback sequence validation

1. Disable merchant read transition routing.
2. Route all merchant traffic back to the monolith.
3. Confirm gateway configuration is active.
4. Validate monolith public merchant profile route.
5. Validate monolith merchant location read and write routes.
6. Confirm merchant-service no longer receives production traffic.
7. Preserve logs and metrics for investigation.

## Dependency validation

- Monolith remains deployed and healthy throughout cutover.
- Gateway can route all merchant traffic back to monolith.
- No merchant-service write ownership is introduced.
- No database migration reversal is required.
- Auth fallback behavior remains available through existing gateway/auth configuration.

## Rollback timing expectations

- Routing rollback should complete within minutes once approved by the operator.
- Health validation should begin immediately after rollback.
- Incident review can proceed after traffic is confirmed stable on the monolith.

## Operational risks

- Gateway config propagation delay.
- Incomplete route coverage for unknown merchant paths.
- Misclassification of Merchant Products or dashboard routes.
- Monitoring gaps that delay rollback detection.

## Approval status

ROLLBACK READY
