# Plan: audit fixes F3, F4, F5 (APPROVED 2026-12-20; LIVE: F5 in deploy A, F4 and F3 in deploy B)

User, 2026-12-20: «plan f3, f4, f5 bug fixes, check if building them will interfere with ongoing work».
Findings: [audit-report.md](audit-report.md). F1 and F2: [audit-fixes-plan.md](audit-fixes-plan.md).

**Done when:** a few networks cannot fill the 500 alert places with made-up addresses; a push group the queue
gives up on is sent again by a later cron run; «Завтра» in «Мої місця» works for each saved address's own city.

## Overlap with ongoing work (checked 2026-12-20)
Two things are in progress, both uncommitted on top of `9543fed`:
- **F1 and F2**, worktree `.claude/worktrees/audit-fixes-f98b0d` (branch `claude/audit-fixes-f98b0d`). It changes
  `cron.ts`, `db/cleanup.ts`, `schema.sql`, adds migration `0005_report_limits.sql`, and moves the alarm email to
  a shared `schedule/alarm.ts`. Its plan also keeps `0006` for dropping `houses_position`.
- **Map speed**, main checkout: `apps/web/index.html`, `city-data/load-city.ts`, `features/map/*`, new
  `scripts/measure-map/`, plus edits to `CLAUDE.md` and `session-handoff.md`.

| Fix | Files | Clash | So |
|---|---|---|---|
| F3 | `alerts/accept.ts`, `reports/hash.ts`, `reports/keys.ts`, `routes/alerts`, `push/send.ts`, shared `alert-types.ts`; uses the email from F2 | Needs `schedule/alarm.ts`, which exists only in the F1/F2 worktree | **After F1/F2 is committed and merged into `ux-fixes`** |
| F4 | `cron.ts`, new `db/stale-claims.ts`, `schema.sql`, a migration | Same `cron.ts` and `schema.sql` lines as F1/F2; migration number | **After F1/F2.** Migration becomes `0006_stale_claims.sql`; dropping `houses_position` moves to `0007` (edit that note in audit-fixes-plan.md) |
| F5 | `features/lines/SavedLines.tsx`, `DaySwitch.tsx`, `LineCard.tsx`, new pure `lines/tomorrow-ready.ts` | None: map speed touches no file in `features/lines/` or `App.tsx` | **Can start now**, in its own worktree |

Other things to watch:
- **Measuring.** Map speed measures timings on this PC. No tests or builds of F5 while its measure script runs.
- **Deploys.** A deploy ships the whole branch. Deploy F5 only once map speed is either committed and checked, or
  left out of the build; never with half-done map files. F4's migration goes with or after F1's `0005`.
- **Docs.** `CLAUDE.md` and `session-handoff.md` already have uncommitted edits in the main checkout. Only one line
  each is added here, so merging is easy.

## F3. One person can fill all 500 alert places
1. **Wider IPv6 count for alerts** (`reports/hash.ts`, `reports/keys.ts`, `alerts/accept.ts`). Besides the /64,
   alert writes are also counted per **/48**: at most **120 a day per /48** (60 per /64 stays). IPv4 is unchanged.
   Reports keep their own limits (F1); the /48 key is only used for alerts.
2. **Test push on sign-up** (`alerts/accept.ts`, `push/send.ts`). When a push address is not in the database
   yet, the Worker sends it one short push before storing the alert. A 404 or 410, or no answer in 5 s, refuses the
   sign-up with a new answer `push_failed`; the app shows «Не вдалося увімкнути сповіщення. Спробуйте ще раз.»
   - Phones must show every push (Chrome and Safari rule), so the user sees **«Сповіщення увімкнено»** once.
   - An address already stored (the app re-sends alerts to keep them alive) is not tested again.
   - Made-up addresses on real push hosts get a 404/410, so they never take a place.
3. **Owner email near the cap.** When a new alert makes the total **400 or more**, the owner gets an email, at most
   one per Kyiv day. Reuses `schedule/alarm.ts` from F2.
4. **Not changed:** the 500 total (it follows the free plan's limits).

Tests: /48 limit with many /64s; IPv4 unchanged; test push 201 stores, 404/410/timeout refuses, stored address not
retested; the email at 400 and not twice a day; the app shows the new message.

## F4. A push group that fails every queue delivery is lost
1. **Cron undoes old claims** (new `db/stale-claims.ts`, called in `cron.ts` before `sendSchedulePushes`, both
   runs). A claim still held **15 minutes** after it was made is undone, with the same rules as a failed push
   (`unclaimStatements`, `unclaimSentStatements`): the next run plans the push again.
   - 15 minutes: a group needs at most about 2 minutes of queue tries; the rest is room for a backed-up queue.
   - No double push: the queue checks the claim before sending, so a late delivery of the old group finds it
     undone and skips it.
   - Pushes whose time has passed are not planned again (the planner already checks this).
2. **Cheap to run** every 10 minutes: partial indexes `ON alert_sent (sent_at) WHERE claim IS NOT NULL` and
   the same on `schedule_sent`. Migration `0006_stale_claims.sql`, also in `schema.sql`.
3. **One log line** when anything was undone: «claims undone: 3». Counts only, as the push summary.
4. **Not chosen:** a dead-letter queue. It needs a second queue made in Cloudflare and a consumer, for the same result.

Tests: a claim held 16 minutes is undone and the next run queues the push again; 14 minutes is left; a settled
record is never touched; a late delivery after the undo sends nothing; the query uses the new index.

## F5. «Завтра» follows the open city
1. **New pure `lines/tomorrow-ready.ts`:** «Завтра» is on when **any** saved address's own city (via `lineHours`)
   has tomorrow's hours. `SavedLines.tsx` uses it for `DaySwitch` and for the day fallback on line 17.
2. **Card without tomorrow** (`LineCard.tsx`): on «Завтра», an address whose city has no tomorrow yet shows
   **«Графік на завтра ще не опубліковано»** instead of hours. It never shows today's hours as tomorrow's.
3. A tapped "tomorrow" push for a Вінниця address while Lviv is open now opens on tomorrow with Вінниця's hours.
4. Check while building that `useNeededCities` loads the schedule of every saved address's city; if not, add it.

Tests: Lviv open without tomorrow + Вінниця address with tomorrow → switch on, Вінниця card shows tomorrow, Lviv
card shows the "not published" text; the other way round; no address with tomorrow → switch off, as now.

## F5 result (built 2026-12-20, uncommitted)
Worktree `.claude/worktrees/f5-tomorrow`, branch `claude/f5-tomorrow` from `9543fed`. **Not committed, not deployed.**
- New `features/lines/tomorrow-ready.ts` (pure; also holds the «Графік на завтра ще не опубліковано» text).
- `SavedLines.tsx` uses it for the switch and the day fallback; `LineCard.tsx` shows the text on «Завтра» when the
  card's city has no tomorrow; `DaySwitch.tsx` uses the shared text; `line-hours.ts` exports `Hours`.
- `useNeededCities` already loads every saved address's city: no change needed.
- New `apps/web/test/tomorrow-ready.test.ts` (4 tests). 836 pass, 1 known failure (CC BY credit). Type check clean.
  Tests were run only after the map-speed measure script finished.
- **Not checked in the Browser pane:** on 2026-12-20 evening both cities had tomorrow live, so the bug case needs a
  faked local database. Check it on a day when only one city has published tomorrow.
- Next: the user commits; merge `claude/f5-tomorrow` into `ux-fixes`; deploy with the rest only on the user's go.

## Order of work
1. **F5 now**, own worktree from `ux-fixes`, web only. All tests and type check, a local look in the Browser pane.
2. **Wait for F1/F2** to be committed and merged into `ux-fixes`.
3. **F4**, then **F3** (F3 needs F2's email). One worktree, cut after the merge.
4. Docs and handoff after each part.

Subagents: none proposed. If F5 runs in parallel, it would be one session, Sonnet 5.5 medium (small, one feature
folder, clear tests).

## Deploy (only on the user's go)
- F5: web only, no migration. Rollback: the Worker version before it.
- F3 and F4: migration `0006` after `0005`, then the Worker. Check live: one alert sign-up from a real phone shows
  «Сповіщення увімкнено»; the cron log after the next runs.

## Questions for the user
1. F3: is one visible «Сповіщення увімкнено» push on sign-up fine? Recommended: yes (it is also a useful check).
2. F3: 120 alert writes a day per /48, owner email at 400 of 500? Recommended: yes.
3. F4: undo claims after 15 minutes in the cron, not a dead-letter queue? Recommended: yes.
4. F5 and F3 texts: «Графік на завтра ще не опубліковано», «Сповіщення увімкнено», «Не вдалося увімкнути
   сповіщення. Спробуйте ще раз.» Change them if you want other wording.
5. Build F5 now, before F1/F2 is merged? Recommended: yes.

## Result (2026-12-21)
F5 went live in deploy A (Worker `fb65711f`), F4 and F3 in deploy B (Worker `4ac57535`, migration `0006`). Details of
what was built and checked live: "Release of F1-F5" in [session-handoff.md](session-handoff.md).
