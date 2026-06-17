# Merchant Hardening Roadmap

## Objective

This roadmap organizes the remaining hardening work into phases focused on reducing the current merchant extraction blockers and improving Merchant Production Readiness without implementing changes in this step.

## Phase 1 — Auth consolidation

### Tasks
- Review merchant-service auth guard and decorator duplication.
- Compare merchant-service auth against the shared `libs/auth/` contracts.
- Define the shared auth target and migration path.

### Risks
- Auth logic remains duplicated and drifts from the monolith.
- Future extraction work inherits inconsistent auth behavior.

### Validation criteria
- Shared auth contract identified as the canonical path.
- Merchant-service auth surface mapped to the shared implementation path.

### Rollback criteria
- If auth alignment introduces instability, restore the current merchant-service auth implementation and pause migration planning.

## Phase 2 — Ownership consolidation

### Tasks
- Clarify who owns merchant writes today.
- Define the future owner after extraction.
- Remove any ambiguity in write authority.

### Risks
- Dual-write behavior remains possible.
- Ownership boundaries stay unclear during extraction.

### Validation criteria
- One owner is clearly defined for the merchant write path.
- The gateway dependency is no longer treated as a permanent write path.

### Rollback criteria
- If ownership assumptions are not clear, keep the current monolith-owned path as the safe baseline.

## Phase 3 — Runtime independence

### Tasks
- Review gateway coupling for merchant traffic.
- Reduce operational dependence on the merchant-service pilot.
- Define the conditions required for runtime independence before further extraction.

### Risks
- The gateway creates hidden coupling and distributed-monolith behavior.
- Merchant traffic becomes hard to separate from the pilot service runtime.

### Validation criteria
- Runtime dependency is documented and controlled.
- Merchant traffic can be explained as a cutover concern rather than an always-on service dependency.

### Rollback criteria
- If runtime independence cannot be verified, retain the current gateway routing boundary and pause cutover planning.

## Phase 4 — Production readiness verification

### Tasks
- Re-score Merchant Production Readiness after the above hardening steps.
- Re-run build and tests.
- Confirm the readiness score moves toward the target threshold.

### Risks
- Remediation planning is incomplete and readiness remains under target.
- The project enters cutover consideration too early.

### Validation criteria
- Readiness score exceeds 80/100 before cutover discussion.
- Build and tests remain green.

### Rollback criteria
- If readiness does not improve or the dependency model remains unstable, stop and return to the hardening phase.

## Expected result

The hardening roadmap should move the project from the current 38/100 readiness posture toward a stable, reviewable state before any merchant cutover discussion is appropriate.

## Verification

Fresh verification run completed for this planning document:
- npm run build: passed
- npm test -- --runInBand: passed (2 test suites, 2 tests)
