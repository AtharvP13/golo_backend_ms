# Payments Extraction Audit

## Audit outcome

The current Payments pilot is a useful architecture experiment, but it is not yet a valid first extraction target.

The stand-alone runtime boots, but the live dependency analysis shows that Payments is still coupled to the monolith's shared auth and user infrastructure. That means the domain is not yet a clean, independently owned bounded context.

## Executive summary

The Payments domain should not be treated as the first real service extraction candidate.

Why:
- Payments routes are protected by JWT-based guards.
- The JWT guard depends on the Users auth strategy.
- The Users module pulls in Ads and shared runtime infrastructure.
- The isolated Payments runtime therefore still depends on hidden monolith boundaries to function.

This is a red flag against the current extraction order and confirms that the first service boundary should be Auth, not Payments.

---

## Dependency findings

### 1. Payments depends on JWT validation

The Payments controller uses JWT-based auth guards:
- Payments routes require JwtAuthGuard.
- JwtAuthGuard delegates to the passport "jwt" strategy.

This means a true Payments service cannot stand alone unless it owns its own token validation path.

### 2. JWT validation depends on the Users domain

The JwtStrategy implementation lives in the Users domain and depends on:
- ConfigService for JWT_SECRET
- Mongoose user model access for user identity lookup

This is not a pure Payments concern. It is a shared auth concern that should be owned by its own service boundary.

### 3. Users module pulls in wider infra

The Users module is not isolated. It imports:
- KafkaModule
- AdsModule (via forwardRef)
- RedisModule
- shared Mongoose feature models

This creates a dependency chain like:

Payments
  -> JWT Guard
  -> JwtStrategy
  -> UsersModule
  -> AdsModule
  -> shared infra (Kafka / Redis / Mongo / config)

### 4. Result

Payments cannot yet run independently as a bounded context.

The standalone service pilot proved the dependency chain exists, not that the Payments domain is extraction-ready.

---

## Hidden dependency chain observed

Observed chain during the service pilot:

Payments
  -> JwtAuthGuard
  -> passport-jwt strategy
  -> Users auth infrastructure
  -> AdsModule / shared user runtime
  -> additional monolith dependencies

This is not the expected shape of an extracted domain.

A clean extraction candidate should instead look like:

Payments
  -> PaymentsService
  -> PaymentsController
  -> PaymentRepository
  -> PaymentEvents
  -> JWT Validation contract
  -> Config
  -> Logger
  -> Database

The current pilot does not yet match that boundary.

---

## Required contracts for a future Payments service

Before Payments can be considered a viable extracted service, these contracts must be owned or provided externally:

### Authentication contracts
- GetCurrentUser
- ValidateToken
- GetUserRoles

These must be stable and available without requiring the monolith's Users module to be imported.

### Payment contracts
- CreatePaymentOrder
- VerifyPayment
- RefundPayment
- MarkPaymentFailed

### Event contracts
- PaymentCreated
- PaymentCompleted
- RefundProcessed
- VoucherRedeemed

These event names should be treated as explicit contract boundaries between the Payments domain and its downstream consumers.

---

## Required extraction readiness rules

A domain is not extraction-ready just because its Nest runtime starts.

It must satisfy all of the following:

1. It can boot without importing unrelated modules.
2. It can authenticate requests through its own auth boundary.
3. It exposes a minimal set of contracts instead of depending on shared monolith features.
4. It owns its persistence and event publishing path.
5. It does not rely on hidden user, ads, reviews, or marketplace cross-imports.

Payments currently fails the first three of these tests.

---

## Recommended action

### Keep the Payments pilot as a laboratory

Do not delete the isolated Payments service. It is still useful as a discovery artifact.

However, the pilot should be treated as:
- a dependency analysis tool,
- a runtime experiment,
- a boundary-validation sandbox,
- not yet a production extraction target.

### Freeze further Payments extraction work

Stop adding more extraction work to Payments until its auth boundary and domain contracts are separated.

---

## Correct next step in the migration order

The next real extraction target should be Auth Service, not Payments.

Auth Service should own:
- JWT Strategy
- JWT Guards
- Login / refresh / session handling
- OTP and verification flows
- token validation and user identity contracts

The goal for that pilot should be:
- Auth service boots on its own
- Monolith still works
- Gateway can validate JWT
- Shared identity contracts become explicit

Only after the auth boundary is genuinely independent should the team revisit Payments, Merchant, and Marketplace extraction in the planned order.

---

## Dependency matrix to build next

Before any further service split, maintain a simple dependency matrix for each domain.

Example format:

Module | Can boot alone? | Auth dependency? | Hidden dependencies | Extraction status
Payments | Partial | Yes | JWT, Users, Ads infra | Freeze / audit
Merchant | Pending | Pending | Pending audit | Pending
Marketplace | Pending | Pending | Pending audit | Pending
Communication | Pending | Pending | Pending audit | Pending

This matrix should become the standard gate for every future extraction candidate.

---

## Conclusion

The current Payments pilot yielded an important architectural insight:

Payments is not yet an independently owned service boundary.

That is not a failure of the experiment. It is the correct result of a real dependency audit.

The correct response is to:
1. preserve the pilot as a laboratory,
2. document the dependency findings,
3. move the next extraction effort to Auth Service, and
4. continue building a real dependency matrix before extracting any more domains.
