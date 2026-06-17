# Platform Engineering Refinements

- [x] **Phase 1: Merchant Dashboard BFF Decoupling**
  - [x] Delete `MongooseModule` from `app.module.ts`.
  - [x] Delete schemas folder in `merchant-dashboard-bff`.
  - [x] Refactor `merchant-dashboard.service.ts` to use `InternalHttpService` only.
  - [x] Verify `grep -R "@nestjs/mongoose" services/merchant-dashboard-bff` yields 0.

- [x] **Phase 2: Gateway Refactor**
  - [x] Create `gateway/routes.config.ts` with `RouteConfig[]`.
  - [x] Refactor `gateway.controller.ts` to use the route config array (Target < 200 lines).

- [x] **Phase 3: Kafka Envelope Compatibility**
  - [x] Update `getValue` in all `*.kafka.controller.ts` to check `val.metadata?.version`.
  - [x] Add `getEnvelope` to all `*.kafka.controller.ts` to expose raw message.
  - [x] Update `getCorrelationId` to check both envelope and headers.
  - [x] Check for DLQ/Retry mechanisms to ensure they are compatible.
