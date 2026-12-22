# Івано-Франківськ: hours straight from Прикарпаттяобленерго

**Status: step 1 approved and DONE 2026-12-22: the feed answers a Worker. Step 2 approved, built and
LIVE the same day at 10:12 Kyiv (version `fa142d78`, migration `0008` applied); committed in `01339eb`. Step 3: review on 2026-12-25 at 11:00.**

## Goal
Read Івано-Франківськ's outage hours from the power company's own feed, and keep Svitlobot as the backup.

## What was checked, 2026-12-22 (from the user's PC)
- The feed is the one the company's page <https://svitlo.oe.if.ua> uses:
  `GET https://be-svitlo.oe.if.ua/schedule-by-queue?queue=1.1`, one request per підчерга, about 200 bytes, no bot check.
  `GET /gpv-queue-list` gives the 12 підчерги, 1.1 to 6.2, the same as ours.
- Shape: `[{eventDate: "22.12.2026", queues: {"1.1": [{shutdownHours, from: "17:00", to: "20:00", status: 1}]},
  createdAt: "21.12.2026 20:35", scheduleApprovedSince: "22.12.2026 07:17"}]`.
- **All 12 підчерги were the same as Svitlobot's for 22.12.** Svitlobot's file was stamped 20:36:38, about a minute after the
  company's 20:35. So the gain is one source fewer to depend on, not fresher hours, going by this one publication.
- It sends no ETag, so every run reads all 12 answers in full.
- `robots.txt`: the page's allows everything; the feed's address answers 403, so it states no rules. No terms were looked for.

## Not known yet
1. ~~Whether the feed answers our Worker~~ It does, see the result of step 1. Runs over days are not tested yet.
2. What it answers when tomorrow is not published, when there are no outages at all, and in an emergency. An empty list was
   seen only for a підчерга with no outages on a published day.
3. How it writes an outage that ends at midnight (`00:00`, `24:00` or `23:59`), and what `status` other than 1 means.

## Steps
**1. Can the Worker read it?** A throwaway script run with `wrangler dev --remote` (runs on Cloudflare, not deployed, no database)
asks for the queue list and one підчерга. On 403 or a bot check: **stop**, stay on Svitlobot, write it down. No workaround.

**Result, 2026-12-22: PASSED.** `wrangler dev --remote`, Warsaw (WAW), the app's own user agent: 3 calls, each asking for the queue list
and 1.1, all HTTP 200 in 190-470 ms, no bot check, the same hours for 1.1 as from the PC. The script was in the scratchpad; nothing was deployed.
Limit of the test: one location, a few minutes, a preview and not a scheduled run. Step 2 measures the rest.

**2. Compare quietly for at least 3 days.** Users still see Svitlobot's hours.
- `apps/worker/src/oeif/client.ts` reads the 12 answers; `packages/shared/src/oeif-parse.ts` is the pure reader. Anything not understood
  is «unknown», never «no outages».
- `apps/worker/src/oeif/compare-job.ts` runs inside the existing :02 run (all 5 free triggers are used), after the city's
  hours and pushes, and can never stop them.
- Migration `0008`, table `oeif_compare`: both versions, the raw answer, the result per підчерга and the error. A new row only when
  something changes; otherwise only the «last seen» time.
- Limits: 12 more outgoing requests, so at most 36 of 50 in a run. CPU is measured after the deploy (now 14-31 ms; pay at about 40).
- Tests: the reader, a failing feed, a feed that differs, and that a compare failure leaves the hours and pushes alone.

**Result, 2026-12-22: built, local only.** Files: `packages/shared/src/oeif-parse.ts`; in `apps/worker`: `src/oeif/{client,match,compare-job}.ts`,
`src/db/oeif-compare.ts`, `migrations/0008_oeif_compare.sql`, `schema.sql`, one line in `src/cron.ts`. `isoDate` and `clock` in `schedule-parse.ts` are now exported.
- It compares with the copy users see (table `schedules`), so Svitlobot is not asked again. Two rows of work a run: today and tomorrow.
- A failed read is a row with `summary = 'error'`; `runs` counts how many runs in a row said the same.
- A `status` other than 1, or hours that contradict `shutdownHours`, make that підчерга unknown; `raw` keeps the answer to look at.
- Checked: 930 JS tests, 262 Python tests, type check, two local runs with the real feed (12 of 12 the same for 22.12; 23.12 in neither source).
  Not checked: CPU time on Cloudflare, tomorrow's hours, days with changes.
- **Seen:** at 08:35 Svitlobot's stamp had become 07:21 with the same hours, while the feed's `createdAt` stayed 20:35. It probably follows
  `scheduleApprovedSince` (07:17). So the stamps can be hours apart, which makes the trap in step 4 matter more.

**Live 2026-12-22, 10:12:** migration `0008` applied, version `fa142d78-4d4c-46ec-9018-4f70da459f7d`. First run: 12 of 12 `same` for 22.12, `none` for
23.12, no error. CPU of the 10:22 run: 24 ms (one run, no change to store; other cities 12-20 ms).
App task `oeif-compare-review` (2026-12-25 11:00) reads the table and writes the findings here. Version before: `3c3247b0-8979-4bb6-940d-127f5a23a6d0`.
**To read the result:**
`SELECT day, summary, SUM(runs) AS runs, MIN(checked_at), MAX(last_seen_at) FROM oeif_compare GROUP BY day, summary` with
`npx wrangler d1 execute svitlomap --remote --command "..."`; then look at `matches`, `raw` and `error` of rows that are not `same` or `none`.

**3. Decide with the user.** Switch only if: at least 3 days and one changed schedule were seen; every difference is explained; the three
unknowns that came up are handled; at least 99% of runs could read the feed; CPU stays under 40 ms. If there were too few outages, compare longer.

**4. Switch.** The :02 run reads the company first and Svitlobot only when that fails or is not understood.
- **Trap:** `saveSchedule` refuses a copy dated earlier than the stored one. After a fallback the stored stamp is Svitlobot's, minutes
  or hours later, so the company's same hours would be refused and look out of date. Same hours must count as a fresh check. Gets its own test.
- The owner's email goes out only when both sources fail for an hour, as now, and names both.
- Texts: `city-texts.ts` and `about-cities.ts` name «Прикарпаттяобленерго» for hours, with Світлобот as the backup.
- The compare job goes away; its table is dropped by a later migration.

## Not in this plan
- The site's address search. It would mean sending many addresses to their server: ask the company first.
- Showing Івано-Франківськ to everyone, other cities, `scheduleApprovedSince` in the app.

## Deploys and undo
- Two deploys (steps 2 and 4), each only on the user's yes. Migration `0008` only adds a table, so it can stay after a rollback.
- **A deploy also publishes `apps/web/dist`.** The uncommitted villages and Хмельницький data must be either finished first or left out
  by building from the last live commit in a worktree.
- Undo: `npx wrangler rollback <version before>` in `apps/worker`; the version is written here at each deploy.

## Who does it
The main session, no subagents: the pieces are small and depend on each other.
