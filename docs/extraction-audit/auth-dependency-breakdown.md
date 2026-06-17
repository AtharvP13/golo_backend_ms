# Auth Dependency Extraction Audit

## Objective

This audit records the current auth dependency surface before the first controlled Auth Service pilot. The focus is on the dependencies that currently keep Auth coupled to the monolith and on the specific replacements that the pilot must avoid or abstract.

---

## Internal dependencies

### Current auth imports and runtime couplings

The auth flow currently depends on the following internal modules and runtime pieces:

1. UsersModule
   - Directly owns the current auth/controller/service/strategy boundary.
   - Provides the user model, JWT strategy, Passport integration, and the current login/register/token logic.
   - This remains the biggest dependency to remove before Auth can stand on its own.

2. KafkaModule
   - Used to publish auth-related events such as user registration and login activity.
   - This is not required for token issuance itself, but it is part of the current user-auth event model.

3. RedisModule
   - Used for caching and profile-related user state.
   - It is not the core of the login/refresh path, but it is part of the current runtime surface.

4. EmailModule
   - The current auth path uses email / OTP behavior through the user domain flow, even though it is not yet isolated as a dedicated module.
   - OTP and password-reset flows are still coupled to the monolith runtime.

5. AdsModule
   - Injected through UsersService and related auth-adjacent flows.
   - This is not part of authentication itself and should not be required by the pilot.

6. MerchantModule
   - The current login path and account response logic are tied to merchant-profile handling.
   - Merchant identity is still part of the monolith-owned auth experience today.

7. PaymentsModule
   - The current auth/user service surface still references payment-related models and runtime behavior.
   - These are not needed for the core token path and should remain out of the pilot.

---

### Dependency classification

| Dependency | Current role in auth | Classification | Why |
| --- | --- | --- | --- |
| UsersModule | Primary auth runtime, DTOs, JWT strategy, user model, refresh/session handling | Required today; can be replaced by contract; must migrate later | This is the dominant auth ownership boundary today. |
| KafkaModule | Event publication for registration/login activity | Optional for core auth; can be replaced by event | Token issuance does not need Kafka, but auth events are part of the current runtime contract. |
| RedisModule | Cache/profile support and session-adjacent state | Optional for core auth | Useful for performance/caching, but not required for login/refresh/validate. |
| EmailModule | OTP/reset email path and related account operations | Optional for the pilot; can be replaced by event/notification contract | This is important for account recovery, but not for the minimal login/register/refresh/logout pilot. |
| AdsModule | Auth-adjacent service coupling inside UsersService | Optional; can be replaced by contract | Ads logic is unrelated to auth and should not be imported by the auth service. |
| MerchantModule | Merchant profile and account integration in the current auth response path | Optional; can be replaced by contract | Merchant handling belongs to the merchant domain, not the auth core. |
| PaymentsModule | Payment-model coupling in the current user/auth path | Optional; can be replaced by contract | Payments is outside the auth boundary and should stay out of the pilot. |

### Direct dependency notes

- Direct dependency on UsersModule:
  - The current auth path is embedded in UsersService and JwtStrategy.
  - That is the main reason the auth boundary is not yet independently extractable.

- Direct dependency on KafkaModule:
  - Auth emits events such as USER_REGISTERED and USER_LOGGED_IN through the current user-service path.
  - In the pilot, those should become explicit event contracts rather than a direct runtime dependency.

- Direct dependency on RedisModule:
  - Auth currently relies on Redis for cache/profile support.
  - This is optional for the minimal pilot and should be isolated behind a contract or removed.

- Direct dependency on EmailModule:
  - The current auth path uses email / OTP behavior for account recovery.
  - That is outside the minimal login/register/refresh/logout pilot scope.

- Indirect dependency via AdsModule / MerchantModule / PaymentsModule:
  - These are not authentication primitives, but they are currently coupled into the auth path through the monolith user service.
  - The pilot must avoid importing them.

---

## Database ownership

The auth boundary currently mixes identity and session concerns into the monolith-owned user model. For extraction readiness, ownership should be separated into an auth-owned model set.

| Collection / store | Current state | Target state | Notes |
| --- | --- | --- | --- |
| users | Shared today; must migrate later | Owned by Auth | This is the current primary identity record for login, role, and account metadata. |
| refresh_tokens | Shared today; must migrate later | Owned by Auth | Refresh tokens should be managed by the auth service, not embedded in the monolith user record. |
| sessions | Must migrate later | Owned by Auth | No dedicated session collection exists yet. |
| otp_codes | Shared today; must migrate later | Owned by Auth | OTP and password recovery should become an auth-owned capability. |
| roles | Shared today; must migrate later | Owned by Auth | Role claims are part of auth identity but are used across domains. |
| permissions | Shared today; must migrate later | Owned by Auth | Authorization rules should become explicit auth contracts, not implicit user-domain behavior. |

### Ownership summary

- Current reality: Auth data is still mixed into monolith-owned user and merchant records.
- Pilot target: The pilot should own its own auth-only data model for identity and refresh-token handling, while leaving profile, merchant, payments, ads, and marketplace data in the monolith.

---

## External integrations

| Integration | Current role | Classification | Extraction note |
| --- | --- | --- | --- |
| JWT | Core auth primitive for access and refresh tokens | Required | The pilot must continue to issue, refresh, and validate JWTs independently. |
| Redis | Cache/profile support | Optional | Keep out of the core pilot path unless explicitly needed. |
| Kafka | Event publication and downstream integration | Optional; can be replaced by event | This should become an event-driven contract instead of a hard runtime dependency. |
| Google Login | Social auth provider integration | Optional for the pilot; can be replaced by contract | It is a provider integration, not a core auth primitive. |
| Apple Login | Social auth provider integration | Optional for the pilot; can be replaced by contract | Same as Google Login: provider-specific logic should be isolated. |
| Email OTP | Recovery / verification path | Optional for the pilot; can be replaced by event | Keep out of the initial pilot scope. |
| SMS OTP | Recovery / verification path | Optional for the pilot; can be replaced by event | Keep out of the initial pilot scope. |

---

## Pilot readiness conclusion

The dependency audit confirms the main extraction blocker:

- Auth is still coupled to the monolith through UsersModule, merchant/user models, and cross-domain services.
- Kafka, Redis, and OTP/email flows are runtime dependencies, not core auth primitives.
- The pilot must therefore keep the auth boundary narrow and avoid importing UsersModule, AdsModule, MerchantModule, and PaymentsModule.

This is the correct point to start the first controlled auth-service pilot.
