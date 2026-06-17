# Users Service Migration Report

## Source domain

The monolith Users domain currently lives under `src/users` and includes:

- `users.controller.ts`
- `users.service.ts`
- `users.module.ts`
- `dto/*`
- `schemas/*`
- `strategies/jwt.strategy.ts`

## User schemas/models

- `User` / `users`
- `Notification`
- `UserReport` / `user_reports`
- `PendingMerchantLocation` / `pending_merchant_locations`

The monolith Users module also currently imports non-user schemas:

- `Merchant`
- `Payment`
- `OfferLikeHistory`
- `OfferPromotion`

Those are cross-domain dependencies and should not become owned by `users-service`.

## DTOs

- `RegisterDto`
- `LoginDto`
- `SocialAuthDto`
- `RefreshTokenDto`
- `UserResponseDto`
- `CreateUserReportDto`
- `UpdateStoreLocationDto`

For this extraction, `users-service` reuses the user response contract and owns the core profile/update API surface.

## Required extracted API surface

- `GET /users`
- `GET /users/:id`
- `GET /users/profile`
- `PATCH /users/:id`
- `DELETE /users/:id`

The response envelope remains compatible with the monolith style:

- success responses use `{ success: true, data: ... }`
- destructive success uses `{ success: true }`

## External dependencies found

- Auth/JWT validation
- Redis cache
- Kafka event publishing
- Ads wishlist flows
- Merchant profile provisioning
- Payments
- Offers and liked products
- Audit logs
- Notifications
- OTP email
- User reports

## Extraction decision

`services/users-service` becomes the owner of:

- user profile data
- user settings
- user metadata
- core user lookup/update/delete APIs

The following remain outside this first Users extraction pass:

- auth login/register/session ownership, already handled by auth migration stream
- merchant profile ownership, handled by merchant-service
- marketplace wishlist/ad enrichment
- payments
- offers
- reports/moderation workflows
- email OTP workflows

## Compatibility notes

- The `User` schema is copied from the monolith to preserve fields.
- The extracted service publishes `user.created`, `user.updated`, and `user.deleted`.
- Gateway routing is feature-flagged with `USER_ROUTING_ENABLED` and `USER_SERVICE_URL`.
- Rollback is available by setting `USER_ROUTING_ENABLED=false`.
