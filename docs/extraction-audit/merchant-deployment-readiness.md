# Merchant Deployment Readiness

## Docker-compose readiness

- Merchant-service has independent docker-compose runtime wiring.
- Monolith remains deployed separately as the current production owner.
- Gateway remains the routing control point.
- Merchant-service can be started without becoming the default merchant traffic target.

## Environment variables

- `MONGODB_URI` is required for merchant-service database access.
- `JWT_SECRET` is required for protected merchant read routes.
- `MERCHANT_SERVICE_PORT` controls merchant-service port.
- Gateway merchant transition flags remain documented only until implementation approval.
- `MERCHANT_WRITE_OWNER` must remain conceptually set to monolith during cutover.

## Health checks

- Merchant-service health endpoint must return success before transition.
- Monolith health endpoint must return success before transition.
- Gateway health endpoint must return success before transition.
- Auth health must be validated if auth-service is active.

## Deployment sequence

1. Deploy shared infrastructure.
2. Deploy monolith.
3. Deploy auth service if active.
4. Deploy merchant-service.
5. Deploy gateway with default monolith merchant routing.
6. Apply approved routing transition only during execution window.

## Runtime dependency validation

- Merchant-service depends on MongoDB and shared JWT secret.
- Merchant-service does not require Kafka for cutover scope.
- Merchant-service does not require Redis for approved read-only scope.
- Gateway must be able to route merchant traffic back to monolith.

## Infrastructure assumptions

- MongoDB connectivity is stable.
- Network path from gateway to monolith remains available.
- Network path from gateway to merchant-service is available for approved read routes.
- Logs and metrics are available for gateway, monolith, and merchant-service.

## Decision

DEPLOYMENT READY
