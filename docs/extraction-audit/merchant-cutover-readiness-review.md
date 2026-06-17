# Merchant Cutover Readiness Review

## 1. Open blockers

No open blocker prevents Merchant from entering Cutover Readiness.

The following items remain controlled conditions, not blockers:

- Production merchant traffic must continue to route to the monolith until cutover execution is separately approved.
- The monolith must remain the merchant write owner.
- Merchant-service must remain read-only.
- Merchant Products remain out of scope unless explicitly approved as Merchant-owned.
- Merchant dashboard, offers, banners, promotions, reports, onboarding, approval, status changes, and notification writes remain monolith-owned.

## 2. Assumptions

- The current implementation state supersedes older hardening-review findings that described gateway merchant proxying, merchant-service writes, merchant-service event publishing, or local duplicated auth as active issues.
- The merchant-service is independently deployable but is not the default production route target.
- Merchant-service reads only merchant-owned data for its approved read surface.
- Existing regression tests continue to protect the read-only boundary, absence of event publishing, and absence of monolith auth implementation imports.
- Gateway merchant routing remains monolith-targeted by default.
- Cutover Readiness approval does not authorize production cutover, ownership transfer, write enablement, or product-catalog migration.

## 3. Risks

| Risk | Impact | Current control |
|---|---|---|
| Merchant write ownership is accidentally transferred during readiness work | Could create dual-write or source-of-truth drift | Merchant-service remains read-only; writes stay monolith-owned |
| Merchant Products are pulled into Merchant cutover scope | Could introduce product, inventory, offer, promotion, search, cache, and event coupling | Merchant Products are explicitly out of scope |
| Gateway routing is changed before approval | Could create production dependency on merchant-service before validation | Gateway defaults remain monolith-targeted |
| Older review artifacts are treated as current implementation truth | Could cause incorrect approval or rollback decisions | This review treats current hardening and cutover plan as the controlling state |
| Read payload parity gaps appear during transition | Frontend profile/location behavior could regress | Cutover plan requires parity validation and rollback thresholds |
| Dashboard/analytics dependencies are mistaken for merchant-service responsibilities | Could drag cross-domain reads into merchant-service | Dashboard/analytics remain monolith-owned and out of scope |

## 4. Approval conditions

Merchant is approved to enter Cutover Readiness only under these conditions:

- No production cutover is performed as part of this approval.
- No merchant write ownership is transferred.
- No merchant-service write endpoints are enabled.
- No merchant events are emitted from merchant-service.
- Gateway production merchant routing remains on the monolith until a separately approved cutover execution.
- Merchant Products remain out of scope unless explicitly approved as Merchant-owned.
- The cutover plan is reviewed before any gateway routing transition.
- Build and tests pass before approval is recorded.
- Rollback criteria from the cutover plan remain mandatory for any future execution.

## 5. Final recommendation

APPROVED FOR CUTOVER READINESS
