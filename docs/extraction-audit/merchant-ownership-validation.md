# Merchant Ownership Validation

## Scope

This validation document records the first implementation sprint for ownership-boundary enforcement. The goal is to keep the monolith as the merchant write owner during the current hardening phase and prevent the merchant-service pilot from acting as an independent write authority by default.

## Files changed

- services/merchant-service/src/merchant.service.ts
  - Added an ownership guard that blocks merchant write operations unless an explicit write-enabled flag is set.
- src/merchant-hardening/merchant-service-ownership.spec.ts
  - Added a regression test to confirm merchant-service writes are disabled by default.

## Write ownership matrix

| Path | Current write owner | Status |
| --- | --- | --- |
| Monolith merchant write path | Monolith | Preserved |
| Merchant-service write endpoints | Merchant service (pilot) | Blocked by default |

## Dual-write verification

- The merchant-service write path now refuses to perform create/update/delete/status operations unless the explicit write flag is enabled.
- This reduces the chance of the pilot becoming an independent merchant write authority while the monolith remains the source of truth.

## Rollback verification

- The guard is explicit and can be reverted by enabling the write flag in the runtime environment.
- The monolith-owned path remains intact and is not removed in this sprint.

## Verification

Fresh verification run completed for this implementation sprint:
- npm run build: passed
- npm test -- --runInBand: passed (3 test suites, 3 tests)
