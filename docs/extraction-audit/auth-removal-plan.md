# Auth Removal Plan

## Objective

This plan documents the controlled auth cutover path for the monolith-to-auth-service transition. It is a readiness artifact, not an authorization to remove monolith auth yet.

## Endpoints to Remove

The following monolith auth routes are the primary removal candidates once parity evidence, gateway routing, and rollback procedures are all confirmed:

- POST /users/login
- POST /users/register
- POST /users/refresh
- POST /users/logout

## Controllers Impacted

- UsersController
  - Public login/register/refresh/logout paths currently live here.
- AuthController
  - The pilot auth-service controller is the target parity and cutover reference for the same auth flows.

## Services Impacted

- UsersService
  - Current monolith-owned login/register/refresh/logout behavior and user-response handling.
- JwtStrategy
  - Passport JWT strategy used by the existing monolith authentication boundary.
- JwtAuthGuard
  - Current guard path that still governs protected monolith routes.

## Cutover Readiness Gates

Do not remove monolith auth endpoints until all of the following are complete:

1. Auth parity checklist is evidence-backed for register, login, refresh, logout, OTP, social auth, password reset, and email verification.
2. Gateway routing is stable and forwards auth requests to the auth-service path only when the cutover is enabled.
3. Structured gateway logging is active for requestId, correlationId, method, path, and targetService.
4. Rollback steps are documented and can be executed immediately if production errors appear.

## Rollback Plan

### Step 1: Re-enable monolith routes

- Restore the existing monolith login/register/refresh/logout routes in the current deployment.
- Keep the auth-service pilot available for comparison and shadow validation.

### Step 2: Switch gateway routing

- Point the gateway back to the monolith auth path for /api/auth/* requests.
- Re-enable any existing middleware or header propagation required by the current production path.

### Step 3: Redeploy

- Deploy the rollback configuration to the gateway and application runtime.
- Verify health and auth smoke tests before resuming normal traffic.

## Cutover Notes

- This file is the operational prerequisite for the later Auth Cutover phase.
- It is intentionally conservative: the monolith auth boundary should remain active until parity and rollback evidence are proven.
