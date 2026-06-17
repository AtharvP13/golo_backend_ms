# Service Readiness Scorecard

## Goal

This scorecard turns the dependency matrix into a practical extraction backlog by capturing the evidence currently available from the codebase and runtime analysis.

## Scoring model

- Boot alone: can the module start without pulling unrelated domains?
- Own DB: does the module own its persistence boundary?
- Auth coupling: does the domain depend on JWT or user identity validation?
- Hidden coupling: does the module pull in other domains indirectly?
- Score: 1 = not ready, 10 = ready for extraction.

## Current evidence-based baseline

| Domain | Boot alone | Own DB | Auth coupling | Hidden coupling | Score | Notes |
|---|---|---|---|---|---:|---|
| Users | Partial | Yes | High | High | 4/10 | JWT strategy and user model are central; Users also pulls Ads and shared runtime infra. |
| Merchants | Partial | Yes | Medium | Medium | 5/10 | Clear domain boundary, but merchant flows still depend on shared user and review data. |
| Ads | Partial | Yes | Medium | High | 4/10 | Ads pulls user/report/audit flows and shared infra. |
| Offers | Partial | Yes | Medium | Medium | 5/10 | Offer logic is domain-specific but remains linked to user and merchant data. |
| Reviews | Partial | Yes | Medium | Medium | 5/10 | Review data is domain-focused but still depends on outside user and merchant context. |
| Orders | Partial | Yes | Medium | Medium | 4/10 | Order flows depend on payments and user interactions. |
| Payments | Partial | Yes | High | High | 3/10 | Current pilot proves the auth and users dependency chain is still active. |
| Chats | Partial | Yes | High | Medium | 4/10 | Shared identity and session logic remains tightly coupled. |
| Calls | Partial | Yes | High | Medium | 4/10 | Similar to chats: auth and session concerns remain in the shared path. |
| Analytics | Partial | Yes | Low | Medium | 5/10 | Data/reporting domain is clearer, but still relies on shared reporting and audit flows. |

## Readiness interpretation

- Auth-oriented domains are not yet extraction-ready because their identity validation path is still shared.
- Merchant / marketplace-style domains are not yet ready for a service split because their dependencies still cross into user and shared infra boundaries.
- Payments should remain a laboratory pilot until the auth boundary is separated.

## Immediate backlog

1. Build shared auth and contract libraries under libs/.
2. Introduce gateway routing before any additional service extraction.
3. Re-test the matrix after the auth boundary is separated.
4. Only then revisit Payments, Merchants, and Marketplace extraction in the planned order.
