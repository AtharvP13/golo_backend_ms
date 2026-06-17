# Domain Ownership Map

This document defines the current ownership boundaries for the monolith to reduce future contract drift and accidental cross-domain reads.

## Core domain ownership

| Domain | Owns collections / resources | Notes |
|---|---|---|
| Auth | auth_users, refresh_tokens, otp_codes, sessions, roles, permissions | Auth should own identity/session/token state and publish auth events. |
| Merchant | merchants, merchant_products, merchant_profiles | Merchant-owned business data should not be read directly by Marketplace or Payments. |
| Marketplace | ads, offers, reviews, listings | Marketplace-facing business flows should use explicit contracts instead of shared ad-hoc reads. |
| Payments | orders, payments, vouchers, refunds | Payment and voucher lifecycle should stay in the payment domain boundary. |
| Communication | chats, calls, conversations | Communication logic should own its session and notification contracts. |
| Analytics | reports, audit_logs, analytics_events | Analytics and observability should remain separate from core business ownership. |

## Ownership rules

1. Each domain should own its primary collection names and write paths.
2. Cross-domain reads should happen through contracts, not direct model imports.
3. Shared auth contracts must be versioned and consumed from libs/ only.
4. Event names and payloads must use versioned folders under libs/events/v1/.

## Auth DB ownership target

The Auth Service pilot should own the following data stores:

| Collection / store | Status | Ownership target |
|---|---|---|
| auth_users | Pilot-owned | Auth |
| refresh_tokens | Pilot-owned | Auth |
| otp_codes | Pilot-owned | Auth |
| sessions | Pilot-owned | Auth |
| roles | Shared today, should migrate later | Auth |
| permissions | Shared today, should migrate later | Auth |

The monolith still retains legacy user/profile data for non-auth flows. Auth should not depend on direct imports from UsersModule, AdsModule, MerchantModule, or PaymentsModule for its core login/register/refresh/logout path.

## Extraction implication

These ownership boundaries must be respected before any service is extracted. If a domain reads another domain's primary collections directly, that domain is not yet extraction-ready.
