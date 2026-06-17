# Merchant Monitoring & Observability Review

## Required dashboards

- Gateway merchant route target dashboard.
- Merchant-service health and uptime dashboard.
- Merchant-service latency dashboard.
- Merchant-service 4xx/5xx dashboard.
- Monolith merchant-route latency and error dashboard.
- Payload parity sampling dashboard for approved read routes.

## Required alerts

- Merchant-service health check failure.
- Merchant read 5xx rate above threshold.
- Merchant read p95 latency above threshold.
- Any write method routed to merchant-service.
- Any Merchant Products route routed to merchant-service.
- Merchant-service event emission detected.
- Auth failure rate increase after transition.

## Health endpoints

- Gateway health endpoint.
- Monolith health endpoint.
- Merchant-service `/api/merchant/health`.
- Auth-service health endpoint if auth-service is active in the environment.

## Latency thresholds

- Merchant read p95 should not exceed 25% over monolith baseline during normal transition.
- Merchant read p95 exceeding 2x monolith baseline for 5 consecutive minutes requires rollback.

## Error-rate thresholds

- Merchant read 5xx rate should remain below 1%.
- Merchant read 5xx rate at or above 1% for 5 consecutive minutes requires rollback.

## Kafka/event monitoring requirements

- Merchant-service must emit zero merchant events during read-only cutover.
- Existing monolith event behavior remains unchanged.
- Alert if merchant-service emits merchant profile, location, created, updated, suspended, or product events.

## Cutover monitoring checklist

- Confirm route targets before transition.
- Confirm merchant-service health before transition.
- Start merchant read-route latency and error monitoring.
- Start payload parity sampling.
- Watch auth failures after transition.
- Watch for write traffic to merchant-service.
- Watch for Merchant Products traffic to merchant-service.

## Decision

MONITORING READY
