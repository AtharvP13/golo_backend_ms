# Auth Extraction Audit

## Audit outcome

The current auth domain is not extraction-ready yet.

The auth logic is still embedded inside the monolith’s Users module and depends on shared runtime pieces (JWT, Mongo, Kafka, Redis, Ads, payments, and admin audit infrastructure). This means the domain is currently a platform concern rather than a clean, independently owned bounded context.

---

## Executive summary

The auth domain should be treated as an architecture-discovery target, not as a ready-made service extraction candidate.

Key findings:
- Auth is implemented in the Users module, not in a dedicated auth boundary.
- JWT validation is coupled to the Mongoose user model and environment-config secrets.
- Login / register / OTP / password-reset flows rely on shared monolith services and additional domain models.
- The shared foundation under libs/auth and libs/contracts exists, but production code does not yet consume it.
- The current event contract is Kafka-topic based rather than a clear shared auth contract.

This is a strong signal that Auth Service should be audited and prepared before any extraction begins.

---

## Current auth domain scope

### Primary auth surface
The current auth flow is concentrated in:
- src/users/users.controller.ts
- src/users/users.service.ts
- src/users/strategies/jwt.strategy.ts
- src/common/guards/jwt-auth.guard.ts
- src/common/decorators/current-user.decorator.ts

The main user-facing flows are:
1. Register
2. Login
3. Social auth
4. Refresh token handling
5. Logout
6. Password change via OTP
7. Profile and merchant profile access

### Session and identity model
The current implementation stores identity/session state on the user document:
- refreshTokens
- metadata.lastLoginAt
- metadata.lastLoginIp
- metadata.registeredIp
- passwordChangeOTP / passwordChangeOTPExpiry / passwordChangeOTPVerified

There is no separate session collection or dedicated session service yet. Session state is mixed into the user domain model.

---

## Collections and data ownership

The auth domain currently depends on these models in the monolith:

1. User (primary identity and auth record)
   - Stores email, password hash, role, accountType, JWT-related metadata, OTP fields, refreshTokens.
   - This is the core identity record for login and token validation.

2. Notification
   - Used by the broader user/account flow and supports user-facing notifications.
   - Not an isolated auth collection, but it is part of the current auth-adjacent runtime.

3. Merchant
   - Interacts with merchant account registration and merchant profile access.
   - Auth logic is not isolated from merchant onboarding.

4. UserReport
   - Used by moderation and admin operations that are authenticated through the same guard stack.

5. PendingMerchantLocation
   - Used by the registration and merchant onboarding flow.
   - This is an auth-adjacent operational dependency, not a true auth service concern.

6. Payment / Offer / Ads models (indirectly coupled through UsersService)
   - The current UsersService injects payment, offer, and ads-related models to support the broader monolith.
   - This expands the auth surface beyond pure identity and authentication responsibilities.

### Assessment
The current auth domain owns identity data, but not in a clean bounded-context boundary. It still relies on a shared “users and account operations” module that reaches into unrelated business modules.

---

## Dependency findings

### 1. Auth depends on JWT and Passport infrastructure
The current auth boundary is built around:
- JwtAuthGuard
- PassportStrategy(Strategy)
- ConfigService + JWT secret lookup
- Mongoose User model for user resolution

This is the core dependency that an extracted auth service would need to own.

### 2. UsersModule is not a narrow auth module
The current UsersModule imports:
- Mongoose models for User, Notification, Merchant, UserReport, Payment, OfferLikeHistory, OfferPromotion
- PassportModule
- JwtModule
- KafkaModule
- RedisModule
- AdsModule (via forwardRef)

This means the auth domain currently pulls in:
- Kafka eventing
- Redis caching
- Ads cross-domain coupling
- Payment and promotions-related models

This is the main reason the domain is not yet extraction-ready.

### 3. Hidden coupling from the Payments pilot
The existing Payments pilot imports JwtStrategy directly from the monolith users path:
- services/payments-service/src/app.module.ts

That confirms the current architecture still depends on monolith-owned auth logic in a way that would block a clean stand-alone extraction.

### 4. Auth is not independently owned
The same UsersService currently handles:
- registration
- login
- password reset OTP
- profile operations
- reporting
- admin moderation
- merchant onboarding helpers
- related cache invalidation

The domain is therefore doing too much at once for a first extraction boundary.

---

## Hidden couplings to watch

The main hidden dependencies that must be resolved before Auth Service extraction are:

1. UsersService -> AdsService
   - UsersService has a forwardRef dependency on AdsService.
   - This couples auth logic to an unrelated domain feature.

2. UsersService -> KafkaService
   - Registration and login publish user events through Kafka topics.
   - This makes auth behavior dependent on event infrastructure and topic contracts.

3. UsersService -> RedisService
   - User profile/dashboard/cache flows rely on cache operations.
   - This is a runtime dependency, not an auth-only concern.

4. UsersService -> AuditLogsService / Payment / Offer models
   - These are additional cross-domain links that make the users/auth module broader than the identity boundary.

5. JwtStrategy -> Mongoose user lookup
   - Token validation requires the user collection to exist, which keeps auth logic tied to the monolith’s persistence model.

6. JwtAuthGuard -> global passport strategy
   - It depends on the currently configured strategy and no external auth contract interface yet.

These are the hidden couplings that must be made explicit before extraction begins.

---

## Contracts and shared identity types

### Existing shared contract foundation
The repository already contains shared auth and contract artifacts under:
- libs/auth/current-user.ts
- libs/auth/jwt-payload.ts
- libs/auth/auth-contracts.ts
- libs/contracts/user/user.dto.ts

These define the intended shared identity surface:
- CurrentUser
- JwtPayload
- AuthContracts
- UserDto

### Current production usage
The production code under src/ does not yet use these shared libs for auth contracts.

Observed current state:
- Controllers use local DTOs such as RegisterDto, LoginDto, SocialAuthDto, RefreshTokenDto.
- Guard logic is implemented directly in src/common/guards/jwt-auth.guard.ts.
- Current user extraction is handled by the local decorator in src/common/decorators/current-user.decorator.ts.
- JWT payload validation is implemented directly in src/users/strategies/jwt.strategy.ts.

### Contract-adoption audit result
Status: Not adopted yet.

This means the shared foundation exists, but the production code is still using monolith-local contract definitions instead of the shared libraries.

### Why this matters for extraction
A future Auth Service should not depend on ad-hoc local DTOs or implicit runtime conventions. It should consume stable, explicit contracts for:
- CurrentUser
- JwtPayload
- token validation
- user identity lookup
- account role information

Without that adoption, the auth boundary remains implicit and coupled to the monolith.

---

## Events and messaging contracts

### Current events in the auth domain
The current auth/user flow publishes Kafka topics from UsersService, including:
- USER_REGISTERED
- USER_LOGGED_IN
- USER_LOGGED_OUT
- USER_UPDATED
- USER_DELETED

The event names are defined in src/common/constants/kafka-topics.ts.

### Event contract quality
The current event contract is functional, but it is still tied to the monolith’s Kafka topic convention rather than a dedicated shared auth event contract.

There is also a shared event definition under libs/events/user-created.event.ts, but production auth code currently does not use that shared event abstraction as the source of truth.

### Extraction implication
A future auth service should standardize its event model around explicit contracts such as:
- UserRegistered
- UserLoggedIn
- UserLoggedOut
- PasswordResetRequested
- PasswordResetVerified

The current implementation is close to this shape, but it is not yet explicit enough to be considered an extracted service contract boundary.

---

## OTP and password-reset flow

The password-reset flow is currently implemented inside UsersService and UsersController:
- sendPasswordChangeOTP
- verifyPasswordChangeOTP
- changePasswordWithOTP

This is important for the auth-domain audit because it shows that the current auth logic includes:
- email delivery setup
- OTP generation and expiry handling
- password-change verification state
- secure account recovery behavior

This flow is currently embedded in the user module and depends on SMTP/EMAIL configuration, user model persistence, and the same shared runtime stack.

That is a good sign that the auth boundary is real, but not yet independent or extraction-ready.

---

## Readiness score

Overall auth extraction readiness: 4/10

Breakdown:
- Domain ownership: 4/10
  - The auth logic exists, but it is still mixed into a broad Users module.
- Dependency isolation: 2/10
  - Hidden couplings to Ads, Kafka, Redis, Payments, and user-related models are still present.
- Contract clarity: 3/10
  - Shared libs exist, but production code does not yet adopt them.
- Event boundary clarity: 5/10
  - Kafka topics exist, but they are not yet represented as a clean shared auth contract surface.
- Operational independence: 3/10
  - The domain can run as part of the monolith, but not as an isolated boundary yet.

### Verdict
Auth is a valid next audit target, but it is not yet a safe extraction target.

The next step should be to formalize the auth contracts and dependency map before any service creation work begins.

---

## Recommended next actions before any Auth Service creation

1. Adopt shared auth contracts from libs/auth and libs/contracts for current-user and DTO handling.
2. Separate JWT validation from the monolith Users module into an explicit auth boundary.
3. Remove or isolate the hidden Ads / Kafka / Redis / Payment dependencies from the auth path.
4. Define explicit auth events and auth contracts as stable interfaces.
5. Re-run the dependency audit after the shared-contract adoption is complete.

Only after these steps are complete should Auth Service extraction be considered.
