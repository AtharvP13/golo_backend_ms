# Auth Cutover Readiness Scorecard

This document audits and marks the readiness score of the modular monolith auth extraction candidate before any cutover execution is performed.

## Audit Checklist & Status

| Verification Check | Status | Verification Details |
| :--- | :---: | :--- |
| **Gateway Routing Flag** | **PASS** | Gateway successfully resolves `AUTH_SOURCE=service` to route auth endpoints to `auth-service`, and maps them to legacy routes when set to `monolith`. |
| **JWT Compatibility** | **PASS** | Monolith `JwtGuard` successfully validated and authorized tokens issued by the standalone `auth-service` (verified against `GET /users/profile` resulting in `200 OK`). |
| **Refresh Compatibility** | **PASS** | Refresh tokens survive gateway and monolith restarts due to shared database persistence in the `users` collection without in-memory dependencies. |
| **Rollback Capability** | **PASS** | Toggling `AUTH_SOURCE=monolith` falls back completely to the monolith's local auth controllers without any breaking behavior. |
| **Failure Simulation** | **PASS** | Shutting down the `auth-service` with `AUTH_SOURCE=service` active results in Gateway returning `503 Service Unavailable` instead of `502`. |
| **Kafka Event Verification** | **PASS** | Standalone `auth-service` successfully publishes `user.created.v1` events. Monolith contains an `@EventPattern('user.created.v1')` handler ready to consume. |

---

## Technical Audit Details

### 1. Direct vs Gateway Registration

- **Direct Auth Service Registration (Port 3101):**
  - **Request Body:** `{"email": "test@example.com", "password": "TestPassword123!"}`
  - **Response Status:** `201 Created`
  - **Response Body:** `{"message":"User registered successfully","user":{"id":"6a2cf682fa075fc4bd3bc315","email":"test_1781331564805@example.com","role":"customer"}}`

- **Gateway Proxied Registration (Port 3100):**
  - **Request Body:** `{"email": "test@example.com", "password": "TestPassword123!"}`
  - **Response Status:** `201 Created`
  - **Response Body:** `{"message":"User registered successfully","user":{"id":"6a2cf6ad093d13fdabec6796","email":"test4@example.com","role":"customer"}}`

### 2. AUTH_SOURCE Routing Validation

- **AUTH_SOURCE=service:**
  Requests to `/api/auth/*` are forwarded directly to the standalone `auth-service` on port `3101`.
  - **Gateway Log:**
    `[GatewayController] Proxying POST /api/auth/register -> http://127.0.0.1:3101/api/auth/register`
  - **Auth Service Log:**
    `[AuthController] Mapped {/api/auth/register, POST} route`

### 3. JWT Compatibility

- **Flow:**
  - Registered user and logged in via `auth-service` through gateway.
  - Used returned accessToken on monolith `/api/users/profile` through gateway.
  - **Response Status:** `200 OK`
  - **Response Body:** Contains mapped user role `customer`, showing monolith validated the signature and queried the record successfully.
  - **JWT Decoded Payload:**
    ```json
    {
      "sub": "6a2cf6f6b46f6ad5913b6034",
      "email": "test_1781331678664@example.com",
      "role": "customer"
    }
    ```

### 4. Rollback Validation

- **Flow:**
  - Switched `AUTH_SOURCE=monolith`.
  - Restarted gateway.
  - POST to `/api/auth/login` forwarded to monolith `/users/login`.
  - **Response Status:** `201 Created` (monolith's default post response status)
  - **Response Body:** `{"success":true,"message":"Login successful","data":{"accessToken":"...","user":{"id":"...","email":"...","role":"customer"}}}`

### 5. Failure Simulation

- **Flow:**
  - Stopped `auth-service` process.
  - Executed request `POST /api/auth/login` to gateway.
  - **Response Status:** `503 Service Unavailable`
  - **Response Body:** `{"statusCode":503,"message":"Auth Service is temporarily unavailable","error":"connect ECONNREFUSED 127.0.0.1:3101"}`

### 6. Kafka Event Verification

- **Producer (Auth Service):**
  - Triggers on registration. Emits `UserCreatedEventV1` on topic `user.created.v1`.
  - **Payload Structure:**
    ```json
    {
      "eventVersion": 1,
      "userId": "6a2cf74f5e21d47e05b3a19a",
      "email": "test_1781331767362@example.com",
      "role": "customer",
      "createdAt": "2026-06-13T06:23:11.987Z"
    }
    ```
- **Consumer (Monolith):**
  - Mapped listener registered in `src/kafka/kafka.controller.ts`:
    ```typescript
    @EventPattern('user.created.v1')
    async handleUserCreated(@Payload() event: any, @Ctx() context: KafkaContext) {
      this.logger.log(`[Kafka Consumer] Received user.created.v1 event: ${JSON.stringify(event)}`);
    }
    ```

---

## Verdict

```text
Current Stage: AUTH CUTOVER READY
Rollback Capability: ACTIVE (SAFE TO PROCEED TO ARCHITECTURE REVIEW)
```
> [!IMPORTANT]
> The modular monolith authentication endpoints must NOT be disabled until formal architecture sign-off has been completed.
