# Dependency Matrix Audit

## Purpose

This document is the source of truth for extraction readiness. It records which modules depend on shared infrastructure, which dependencies are hidden, and which domains are still too coupled to be extracted safely.

## How to read this matrix

- Direct dependencies: modules that are explicitly imported or referenced.
- Hidden dependencies: transitive runtime coupling discovered during boot or route testing.
- Extraction score: a practical readiness score from 1 (not ready) to 10 (ready for extraction).

---

## Current baseline matrix

| Module | Direct dependencies | Hidden dependencies | Extraction score | Notes |
|---|---|---|---:|---|
| Payments | JWT Guard, Config, Mongoose, Kafka | Users module, Ads infrastructure, shared auth runtime | 3/10 | Protected routes depend on auth strategy and user identity resolution. |
| Users | Mongoose, Passport, JwtModule, Kafka, AdsModule, Redis | Ads / shared runtime coupling, cross-domain user flows | 4/10 | Auth logic is not yet owned independently. |
| Merchants | Users, Reviews, Mongoose, Kafka, Redis | Merchant profile flows are coupled to user and review data | 5/10 | Clear domain boundary, but still influenced by shared user infra. |
| Ads | Users, Reports, AuditLogs, Redis, Kafka | Auth path, reporting, audit, user activity flows | 4/10 | High coupling to shared infrastructure and user-related services. |
| Orders | Users, Payments, vouchers, offers | Cross-domain ordering and payment handoff | 4/10 | Needs explicit contract boundaries before extraction. |
| Vouchers | Users, Offers, Orders | Shared promotions and user reward flows | 4/10 | Domain-specific logic is interwoven with user/offer data. |
| Reviews | Users, Merchants | Merchant and user profile data | 5/10 | Moderate coupling, but not yet isolated. |
| Communication | Users, Chats, Calls | Shared auth and presence flows | 4/10 | Needs clearer ownership of identity and session contracts. |
| Analytics | Reports, AuditLogs, Users | Shared observability and report generation | 5/10 | More of a support domain than a direct business boundary. |

---

## Dependency findings summary

### Payments
- Direct dependencies: JWT guard, config, Mongo, Kafka.
- Hidden dependencies: Users module, auth strategy, Ads infrastructure path.
- Extraction conclusion: not ready for first extraction.

### Users
- Direct dependencies: Passport/JWT, Mongoose, Redis, Kafka, AdsModule.
- Hidden dependencies: shared user/ads workflows and auth-based identity contracts.
- Extraction conclusion: should be audited as an auth boundary candidate, not as a business domain pilot.

### Merchants
- Direct dependencies: user and review data, Mongo, Kafka, Redis.
- Hidden dependencies: profile, location, and merchant relationship logic that still depends on shared user state.
- Extraction conclusion: audit next after auth foundation is defined.

### Ads
- Direct dependencies: user, report, audit, Redis, Kafka.
- Hidden dependencies: auth and user lifecycle dependencies.
- Extraction conclusion: high-coupling domain; should not be extracted before shared contracts and gateway are in place.

---

## Extraction readiness score guidance

- 9-10: service can boot alone, own auth, own DB, and expose stable contracts
- 7-8: mostly isolated, but still depends on shared runtime or cross-domain contracts
- 4-6: clear domain boundary, but hidden dependencies or auth coupling remain
- 1-3: not ready; extraction would create more migration debt than value

Current overall readiness is:
- Auth boundary: not yet independently owned
- Merchant boundary: partially defined
- Marketplace / Ads / Users: not ready for extraction yet
- Payments: not ready as the first service

---

## Recommended next actions

1. Create the shared contracts layer under libs/.
2. Build the gateway shell before extracting any domain service.
3. Start the Auth Service pilot as the first real service boundary.
4. Re-run this matrix after each pilot to confirm real boundary ownership.

---

## Conclusion

This matrix should become the standard audit artifact for every future extraction candidate.

It exists to answer one question clearly:

"Can this module own its own runtime boundary, or is it still dependent on the monolith?"

At the current stage, Payments and the current user/auth-heavy domains still fail that test.
