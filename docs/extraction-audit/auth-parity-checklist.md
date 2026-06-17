# Auth Parity Checklist

## Goal

Use this checklist to confirm that the monolith and the auth pilot behave the same way before any auth endpoint is removed from the monolith.

## Evidence collected on 2026-06-12

The following table captures the current route and runtime evidence available in this workspace. The verified runtime evidence comes from the live auth-service pilot on port 3101 and from the monolith route definitions in the current codebase.

| Flow | Monolith route | Auth-service route | Status | Evidence |
|---|---|---|---|---|
| Register | POST /users/register | POST /api/auth/register | PASS | Route definitions are present in src/users/users.controller.ts and services/auth-service/src/auth.controller.ts. Verified in the pilot with a Python POST request on 2026-06-12, which returned {"message":"User registered successfully"}. |
| Login | POST /users/login | POST /api/auth/login | PASS | Route definitions are present in src/users/users.controller.ts and services/auth-service/src/auth.controller.ts. Verified in the pilot with a Python POST request on 2026-06-12, which returned accessToken and refreshToken. |
| Refresh | POST /users/refresh | POST /api/auth/refresh | PASS | Route definitions are present in src/users/users.controller.ts and services/auth-service/src/auth.controller.ts. Verified in the pilot with a Python refresh request on 2026-06-12; the response included a new accessToken (HAS_ACCESS_TOKEN True). |
| Logout | POST /users/logout | POST /api/auth/logout | PARTIAL | The route exists on both sides, but the current parity evidence is only route-level. Logout invalidation behavior still needs an explicit token-revocation assertion before cutover. |
| OTP | POST /users/send-password-otp, /verify-password-otp, /change-password-otp | Not implemented in pilot | NOT YET PARITY-VALIDATED | OTP flows are present in the monolith controller and user service, but the pilot controller does not expose equivalent endpoints. |
| Google auth | POST /users/social-auth (provider=google) | Not implemented in pilot | NOT YET PARITY-VALIDATED | Social-auth support is implemented in the monolith via SocialAuthDto and users.service.ts, but the pilot controller does not expose a provider-specific auth path. |
| Apple auth | POST /users/social-auth (provider=apple) | Not implemented in pilot | NOT YET PARITY-VALIDATED | Same monolith social-auth path as above; the auth-service pilot currently has no apple-specific route contract. |
| Password reset | POST /users/send-password-otp, /verify-password-otp, /change-password-otp | Not implemented in pilot | NOT YET PARITY-VALIDATED | Password reset is currently handled through OTP flows in the monolith. The pilot does not expose an equivalent reset contract yet. |
| Email verification | No dedicated public route found in current auth path | No dedicated pilot route found | NOT YET IMPLEMENTED | The user schema includes isEmailVerified, but the current controller surface does not expose a dedicated email-verification route for parity comparison. |

## Runtime evidence notes

- Pilot health: GET /health on the auth-service returned 200 during the verification pass on 2026-06-12.
- Register/login/refresh were verified with live POST requests against the pilot on port 3101.
- The monolith route definitions remain the current source of truth for the legacy auth boundary until the cutover gate is met.
- JWT Compatibility (2026-06-13): Attempt to access monolith /users/profile with Auth Service JWT resulted in 401 Unauthorized (`User not found`). This indicates a JWT incompatibility (payload, secret, audience, or issuer mismatch).


## Cutover gate

Do not remove monolith auth endpoints yet. The current evidence confirms the pilot handles the core auth path for register/login/refresh, but OTP, social auth, password reset, and email verification still require explicit parity validation before any removal action is considered.
