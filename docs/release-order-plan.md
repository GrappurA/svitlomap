# Release order: F1-F5 and map speed (DONE 2026-12-21: F1-F5 live, merged into `ux-fixes`)

User, 2026-12-20: «check the ongoing work + f1-f5 bug fixes, and deploy everything in proper order».
Live now: Worker `b26aa766` (commit `9543fed`).

## State found (2026-12-20, 23:20)
| Work | Where | State | Tests |
|---|---|---|---|
| F1 + F2 ([audit-fixes-plan.md](audit-fixes-plan.md)) | worktree `audit-fixes-f98b0d`, branch `claude/audit-fixes-f98b0d`, commit `3162ccb` on `9543fed` | built, committed, not merged | 864 pass, 1 known fail (CC BY credit), type check OK |
| F5 ([audit-fixes-f3-f5-plan.md](audit-fixes-f3-f5-plan.md)) | worktree `f5-tomorrow`, branch `claude/f5-tomorrow` at `9543fed` | built, **uncommitted** | 836 pass, same 1 known fail |
| F3 + F4 | — | approved, **not built** (wait for F1/F2 merge; migration `0006`) | — |
| Map speed ([map-speed-plan.md](map-speed-plan.md)) | main folder, uncommitted | **being built right now** by another session; docs there still say «nothing built» | — |

A deploy ships the whole main folder, so nothing is deployed while the map files there are half done.

## Order
1. **F5:** commit in its worktree, merge `claude/f5-tomorrow` into `ux-fixes` (web only).
2. **F1 + F2:** merge `claude/audit-fixes-f98b0d` into `ux-fixes`. Expected conflicts: docs only
   (`session-handoff.md`, `CLAUDE.md`, the audit docs); code files do not overlap with F5 or map speed.
   The merge waits until the map-speed session has committed or set aside its files (merging into a folder with
   uncommitted edits to the same docs is unsafe).
3. **Deploy A = F1 + F2 + F5:** all tests, type check, build; remote migration `0005` first, then the Worker from the
   main folder (with `data/out/vinnytsia/`). Not on an address-import day (~35,000 row writes).
   Live checks: page and `sw.js` match the build, schedules 200, `rate_tries` table exists, «Завтра» follows the
   city. Rollback: `npx wrangler rollback b26aa766-58a9-46b7-b40f-a1d95e6f3a6b` (`0005` is additive, safe to keep).
4. **F3 + F4:** build on `ux-fixes` as approved (migration `0006_stale_claims.sql`; dropping `houses_position` moves to
   `0007`, note edited in audit-fixes-plan.md). Tests.
5. **Deploy B = F3 + F4:** remote `0006`, then the Worker. Rollback: the version from deploy A.
6. **Map speed:** deployed only after its own before/after measurements and the user's go (its plan step 9).
   If it is committed and checked before step 3, it can ride in deploy A instead; otherwise it waits.
7. Handoff and plan files updated after each step. Not pushed to GitHub unless the user asks.

Two deploys instead of one: each has a single migration and a clean rollback point.

## Open
- Leave map speed out of deploy A (recommended) or wait for it.

## Result (2026-12-21)
- Deploy A (F1 + F2 + F5, Worker `fb65711f`) and deploy B (F4 + F3, Worker `4ac57535`) are LIVE, built from branch
  `release`; migrations `0005` and `0006` applied. Map speed was left out of both.
- `release` is merged into `ux-fixes` (docs conflicts only). Map speed is committed on `ux-fixes`, not deployed:
  the next deploy ships both, web only, no migration. Rollback: `npx wrangler rollback 4ac57535-847f-437a-8286-d568a0f31b70`.
- The Open question above was settled: map speed left out of deploy A.
