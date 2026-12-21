# Plan: audit fixes F1 and F2 (APPROVED 2026-12-20, being built in its own worktree)

User, 2026-12-20: «Plan F1 and F2». Findings: [audit-report.md](audit-report.md).

**Done when:** a flood of refused reports from one network cannot use up the daily database reads, and the
owner gets an email when Lviv's schedule has not updated for about an hour.

## F1. Reports: count every try, make the lookup cheap
This changes the Phase 3 choice "refused writes are not counted" (session-handoff.md, step 6).

1. **Area check first** (`routes/reports.ts`). A building or phone outside the service areas is refused with
   the existing `outside_area` answer, before any database read. The app already has a text for it.
   This also fixes F8. It is needed here too: near the poles the search box would cover a huge number of cells.
2. **Count tries** (new `db/rate-tries.ts`, new table `rate_tries`). One counter row per hashed key and hour,
   raised in a single statement that stops at the limit. Parallel requests cannot pass it, and a refused
   request reads a few rows and writes none. The network is checked first, then the phone, so made-up
   phone IDs cost nothing once the network is over its limit.
   - Limits: **30 tries an hour per phone, 90 per network** (3 times today's caps on accepted reports).
   - The caps on accepted reports (10 and 30 an hour) stay. A wrong try does not use them up.
   - The answer is the existing `rate_limited`. The hourly cleanup deletes old counters.
3. **Cheaper lookup** (`db/targets.ts`). A new index on a narrow east-west strip number plus latitude:
   `houses (CAST(lon * 1000 AS INTEGER), lat, lon, subqueue)`. The query lists the strips it needs.
   No new column, so the import scripts and seed files do not change. Added places use it too.

Measured on a copy of the local database (800 random houses, index rows matched):

| Search radius | Now: middle / worst | New: middle / worst |
|---|---|---|
| 300 m (saved address) | 1,388 / 3,010 | 187 / 591 |
| 100 m (building) | 479 / 1,146 | 34 / 138 |
| 30 m (added place) | 144 / 383 | 7 / 31 |

With the limit of 90 tries, one network could read about 1.3 million rows a day at worst, of the 5 million
allowed. Today it needs about 4 minutes to use them all.

**What this does not stop**
- Someone with many networks (the F3 problem, not in this plan).
- A flood of any API calls using up the free 100,000 Worker requests a day. Only a rule in front of the
  Worker can stop that. Optional step for the user: a rate limiting rule in the Cloudflare dashboard
  for `/api/*`. Check first what the Free plan offers.

## F2. Email when Lviv's schedule stops updating
1. `schedule/update.ts` returns how today's schedule went; it still stores what it can, as now.
2. New `schedule/update-alarm.ts` counts failed runs in a row and sends the email. It reuses
   `afterRun` and `alarmDue`, which move with the email text from `vinnytsia/hours-alarm.ts` to a shared
   `schedule/alarm.ts`. The counters go in the existing table `city_fetch_state`, row `lviv`: no migration.
3. **Same rule as Вінниця:** 6 failed runs in a row (about an hour), at most one email per Kyiv day.
4. **A run counts as failed when** LOE does not answer, the text cannot be read, the date is wrong, or
   any of today's subqueues is unknown. The email names the reason and the last good read.
5. **No false alarm at night.** Just after midnight LOE still shows yesterday's date (seen live
   2026-12-15). Until 06:00 Kyiv, a readable page with yesterday's date is neither a failure nor a
   success when today's hours are already stored. Without stored hours it counts as a failure.
6. A failed email or a failed counter write is logged and never stops the schedule pushes.
   A normal good run adds one small read and no write.

**Not covered:** the scheduled job itself not running, or being stopped by Cloudflare, sends no email. An
outside uptime check would be needed. An unreadable page for tomorrow is also not reported, because LOE
often has no tomorrow yet.

## Order of work
1. F2 with tests: an hour of failures sends one email; a second the same day does not; recovery resets;
   yesterday's date at 00:30, with and without stored hours, and at 06:10; an unknown subqueue; a failed email.
2. F1 with tests: refused tries are counted; limits for phone and network; parallel tries; the next hour;
   outside the area; the same houses found as with the old query at many random points; the query uses the new index.
3. Migration `0005_report_limits.sql` (table `rate_tries`, the new index), the same in `schema.sql`, a migration test.
4. All tests, type check, a local run of a report and a simulated LOE failure. Then update the docs and the handoff.

No subagents: the two parts are small and share the worker's files.

## Deploy (only on the user's go)
1. Migration first, then the Worker. Building the index writes about 35,000 rows of the free
   100,000 a day, so **not on the same day as an address import**.
2. The old index `houses_position` stays at first, so going back to `b26aa766` keeps working normally.
   **Before the next address import it must go** (migration `0006`): an import already writes about 91,000
   rows, and a second index would push it over the daily limit.
3. Check live: schedules answer 200, one report from a real phone, and the `lviv` row after the next runs.

## Questions for the user (no objection on 2026-12-20: the recommendations stand)
1. Are 30 tries an hour per phone and 90 per network fine? Many phones on mobile internet can share one
   network address. Recommended: yes.
2. Should Lviv's email come at most once a day, like Вінниця's? Recommended: yes.
