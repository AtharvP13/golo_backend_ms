# Service Extraction Readiness Plan

## Goal

Move the current modular monolith toward a safer, staged service architecture without breaking the existing runtime path.

## Current readiness status

The monolith is already stable enough to begin the next phase because:

- the app builds successfully,
- the runtime exposes health and Swagger endpoints, and
- the shared infrastructure is already organized around MongoDB, Redis, Kafka, and env-based configuration.

## Dependency-based extraction order

### 1. Payments (best first candidate)

Why this is the best first service candidate:
- the module is narrow and isolated,
- it depends mainly on its own schema and Kafka integration,
- it has fewer cross-domain references than Ads or Users.

Expected extraction scope:
- payments REST handlers,
- payment event publishing,
- payment schema and validation,
- provider integration contract.

### 2. Merchants

Why it is next:
- it is a clear business domain,
- it has moderate coupling to user and review data,
- it already uses Kafka and Redis for event/caching support.

### 3. Ads and Users

These are the most coupled domains in the current codebase:
- Ads depends on User schemas and event infra,
- Users depends on Ads through forward references and shared user/ads workflows.

These should be extracted only after the shared contracts, auth boundary, and gateway foundation are ready.

## Readiness gates before the first real split

1. Standardize shared contracts
   - auth contract
   - event envelope format
   - common error response format
   - health endpoints and metrics naming

2. Separate infra concerns
   - move Mongo connection policy to a dedicated config layer,
   - keep Kafka and Redis optional and explicitly health-checked,
   - ensure each service can run with its own environment file.

3. Prepare the gateway boundary
   - route public APIs through one entry point first,
   - keep internal service-to-service calls event-driven where possible.

4. Extract one domain at a time
   - start with Payments,
   - validate the domain in isolation,
   - only then move to Merchants and then Ads/Users.

## Recommended next implementation actions

- formalize a shared event schema package,
- add a standard health contract for every service,
- create a lightweight API gateway shell,
- move Payments into its own service boundary as the first pilot.
