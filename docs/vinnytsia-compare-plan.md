# Вінниця hours comparison job (feature 3 groundwork), drafted 2026-12-19

Status: **approved 2026-12-19 (user: «Approve, stop early»), built and LIVE 2026-12-19 as Worker version
`ea168b80-16a6-4faf-bbe8-81f759f37306` (commit `b3ec8ef`, migration 0002 applied remote first).** Rollback:
`npx wrangler rollback 96017e00-4cb4-4159-b69f-fd75c0625a2e` in `apps/worker` (the table can stay). Deploy only on the user's go. See «Result» at the end. Decisions behind it: «Grill, feature 3» in
[next-features-plan.md](next-features-plan.md); sources in [data-sources.md](data-sources.md).

## Goal
For one week, read both Вінниця hours sources every 15 minutes and keep a record of where they
differ, so we know before launch whether Svitlobot (main) and svitlo.live (backup) agree, and which
one is right when they do not. Nothing changes in the app and nothing is sent to users.

## Sources read
- **Svitlobot**: `https://raw.githubusercontent.com/Svitlobot-official/timetables/main/vinnytsia/<g>.json`
  for the 12 subqueues (12 small requests). Use today's and tomorrow's `slots` (0 on, 1 off, 2 off first
  30 min, 3 off second 30 min, `null` not published) and `source_updated_at`.
  Each file holds a whole week (`week_start`, `days[]` with `date`), so today and tomorrow are picked by
  Kyiv date; a date missing from `days` counts as not published. Checked again 2026-12-19: 200,
  1.7 KB, `source_updated_at` 2026-12-18 19:46.
- **svitlo.live**: `https://svitlo.live/vinnitsya` (one page, about 74 KB). Read the 24 `td.on/off/
  noinfo` cells of each «сьогодні» and «завтра» table and the date heading each row.
- Both with user agent `SvitloMap/1.0 (+https://svitlomap.online)`, 15 s timeout, size cap.

## What is compared
- Each source becomes the same shape the app already uses: per day, per subqueue, a list of off
  periods (`ScheduleGroups` from `@svitlomap/shared`), or `null` when not published.
- Per day and subqueue the result is one of:
  - `same`: identical periods;
  - `rounding`: they differ only inside half hours Svitlobot marks as 2 or 3 (svitlo.live has whole
    hours only);
  - `differ`: anything else (e.g. 18-19 Dec: Svitlobot no outages, svitlo.live 3 outages);
  - `one_missing`: one source has the day, the other has `null`;
  - `error`: a source failed to load or parse (the reason is kept).
- Days compared: Kyiv today and tomorrow.

## What is stored
- New D1 table `vinnytsia_compare`: one row per run and day: `checked_at`, `day`, Svitlobot's
  `source_updated_at`, both sources' periods as compact JSON, the per-subqueue result, and any error.
  About 2 rows per run, 192 a day, under 1 MB for the week.
- To keep D1 writes low, a run whose data and result equal the previous row for that day writes nothing
  (only a heartbeat time is updated in the same table's newest row).
- Rows older than 21 days are deleted in the hourly cleanup.
- One console line per run: `vinnytsia compare: today same|rounding|differ …, tomorrow …` (Workers
  Logs keep 3 days).

## Where it runs
- A second cron trigger `*/15 * * * *` in `wrangler.toml`; `scheduled()` picks the job by
  `controller.cron`, so the Lviv run (every 10 min) is untouched and a failure in one never stops the
  other. At :00 and :30 both triggers fire, as two separate runs.
- 13 fetches per run, under the free plan's 50 subrequests per run.
- Free plan CPU (10 ms per run): parsing the 74 KB page with one pass of regular expressions and 12
  small JSON files should stay well under it; checked with `wrangler dev` timings before deploy
  ([cron-cpu-plan.md](cron-cpu-plan.md) has the earlier CPU work).

## Files (small modules, logic apart from I/O)
- `apps/worker/src/vinnytsia/svitlobot-client.ts`: fetch + read the 12 files.
- `apps/worker/src/vinnytsia/svitlolive-client.ts`: fetch the page.
- `packages/shared/src/svitlolive-parse.ts`: pure parse of the page into `ScheduleGroups` per day.
- `packages/shared/src/svitlobot-parse.ts`: pure `slots` → `ScheduleGroups`.
- `packages/shared/src/hours-compare.ts`: pure comparison and result per subqueue.
- `apps/worker/src/vinnytsia/compare-job.ts`: the run (fetch both, compare, store, log).
- `apps/worker/src/db/vinnytsia-compare.ts`: table reads and writes.
- `apps/worker/migrations/0002_vinnytsia_compare.sql` and the same table in `schema.sql`.
- `apps/worker/src/index.ts`, `wrangler.toml`, `src/db/cleanup.ts`: the trigger and cleanup.
- Tests: parsers against saved copies of both sources (the 19 Dec copies show today's disagreement),
  comparison cases for each result, the job with fake fetchers.
- `scripts/admin/vinnytsia-compare-report.*`: reads the table (`wrangler d1 execute --remote`) and prints
  a week summary: share of same / rounding / differ / missing / error per day, and the differing
  periods.

## Steps
1. Save today's copies of both sources as test fixtures (`apps/worker/test/fixtures/`).
2. Pure parsers and comparison in `packages/shared`, with tests.
3. Clients, job, table, migration, trigger, cleanup in the Worker, with tests.
4. Report script.
5. Local run with `wrangler dev --test-scheduled` (hit `/__scheduled?cron=*/15+*+*+*+*`), check rows
   and CPU time.
6. Deploy only on the user's go (migration first, then `wrangler deploy` from the clean main folder as
   in [running.md](running.md)); live check: first rows appear within 15 min.
7. After 7 days: run the report, write the result into [data-sources.md](data-sources.md) and decide
   with the user (launch rule from round 2).

## Subagents
None proposed: the job is small and touches one area. If wanted, the parsers and tests (step 2) suit
**Sonnet 5.5 (medium)**: well-scoped pure functions with fixtures.

## Not in this job
The app does not use either source yet; switching rules (round 3) come with feature 3 itself. No
pushes, no API route, nothing for Lviv changes.

## Stop rule (user, 2026-12-19: stop early)
Up to 7 days, stopped earlier after **3 Kyiv days in a row that agree**: every subqueue of today ends
the day `same` or `rounding` (no `differ`, no `error`). The report script says when that holds; then
the trigger is removed on the user's go.

## Result (built 2026-12-19, steps 1-5)
- Files as listed above, with these changes from the draft:
  - Fixtures live in `packages/shared/test/fixtures/vinnytsia/` (12 Svitlobot files and the svitlo.live
    page, saved 2026-12-19 10:17 Kyiv), next to the parsers that read them.
  - Old rows are deleted by the job itself (first run of each hour), not in `db/cleanup.ts`, so a missing
    table can never break the Lviv cleanup.
  - Extra modules: `packages/shared/src/hour-slots.ts` (outages to and from 48 half-hour slots) and
    `apps/worker/src/vinnytsia/fetch-text.ts` (one GET with timeout and size cap).
  - Extra result `none`: neither source has the day (normal for tomorrow before it is published).
  - The table keeps `checked_at` (first run with this data) and `last_seen_at` (latest run with the
    same data) instead of a separate heartbeat.
  - Report: `scripts/admin/vinnytsia-report-text.ts` (pure, tested) and
    `vinnytsia-compare-report.ts`; `npm run vinnytsia-report [-- --remote]`. It prints each day's last
    state, hours per result while the day was today, the differing subqueues with both sources'
    periods, and whether the stop rule is met.
- Masks were first per minute: about 3 ms per run in Node on this PC (5 ms cold). Switched to half-hour
  slots (exact for both sources): **0.7 ms per run**, well under the free plan's 10 ms.
- Tests: 30 new (22 shared, 5 job and migration, 3 report); **749 pass**, type check clean.
- Local run (`wrangler dev`, local D1 with `0002` applied): `vinnytsia compare: today differ (differ 12)
  new, tomorrow none (none 12) new`; a second run only moved `last_seen_at`; the Lviv `*/10` trigger
  still runs the Lviv job.
- **First finding, 2026-12-19:** Svitlobot says no outages today for all 12 subqueues
  (`source_updated_at` 2026-12-18 19:46), svitlo.live shows 2-3 outages in each (e.g. 1.1 08-10,
  12-16, 18-22). VOE's own post said ГПВ apply on 19.12 for the whole oblast, which agrees with
  svitlo.live, not Svitlobot.
- **To deploy (user's go):** commit; from `apps/worker`, `npx wrangler d1 migrations apply svitlomap
  --remote` first (adds only the new table), then deploy from the clean main folder as in
  [running.md](running.md). Live check: the `vinnytsia compare:` line in Workers Logs and 2 rows
  within 15 minutes (`npm run vinnytsia-report -- --remote`).

## Live result, 2026-12-19
- The `*/15` trigger first fired at 08:45 UTC, about 19 min after the deploy (08:26); the 08:30 run did
  not happen (Cloudflare: new cron triggers can take up to 15 min).
- **Blocker: svitlo.live answers the Worker with HTTP 403**, while the same request (same user agent)
  from the user's PC gets 200. Svitlobot loads fine. The log line: `vinnytsia compare: today error
  (error 12) new, tomorrow error (error 12) new; svitlo.live: HTTP 403`. CPU 10 ms for that run
  (the Lviv run 13 ms). Likely svitlo.live (behind Cloudflare) refuses requests from Workers. We do not
  disguise the request or route around the block. The job keeps running and storing error rows (few
  writes, deduplicated) until the user decides.

## PC runner (user chose 2026-12-19: «Run it from my PC»; approved «Approve, local file»; built)
**Built 2026-12-19:** `scripts/vinnytsia-compare/{run.ts,sqlite-d1.ts,schedule.ps1}`, report `--pc`,
Worker `*/15` trigger and dispatch removed in the code (`wrangler.toml`, `index.ts`). 750 tests pass,
type check clean. Real runs from the PC work, also through `conhost --headless` (no window); first
rows in `data/vinnytsia/compare.sqlite`. `schedule.ps1` is ASCII only (Windows PowerShell 5.1 misreads
UTF-8 without BOM). **Not done yet:** the task is not created (user's go: run `schedule.ps1`), and the
Worker without the trigger is not deployed: another session's unfinished feature 5 work is in the same
folder (`wrangler.toml` assets binding, `env.ts`, `router.ts`, `http/data-files.ts`), and running.md
forbids deploying unfinished work. Until then the Worker keeps storing deduplicated 403 error rows.
Checked: the Worker's own clients (`apps/worker/src/vinnytsia/*-client.ts`) run unchanged under plain
Node 24 on the user's PC, and svitlo.live answers them there (both sources read, 2026-12-19).
- **Runner** `scripts/vinnytsia-compare/run.ts`: calls the same `runVinnytsiaCompare()` with Node's
  `fetch` and a small D1 stand-in over `node:sqlite` (`scripts/vinnytsia-compare/sqlite-d1.ts`), so the
  comparison, dedup and 21-day cleanup are the tested Worker code, not a copy.
- **Storage: a local SQLite file** `data/vinnytsia/compare.sqlite` (gitignored), the same
  `vinnytsia_compare` table, created on first run from migration 0002. Nothing is written to the live
  database, no wrangler login is needed per run. (Alternative: write to live D1 through wrangler; two
  wrangler calls per run, fails quietly when the login expires. Not recommended.)
- **Log:** each run appends its `vinnytsia compare:` line with the time to `data/vinnytsia/compare.log`.
- **Schedule:** Windows Task Scheduler task `SvitloMap Vinnytsia compare`, every 15 min, only while the
  user is logged in, no visible window. Created by a script the user can read first
  (`scripts/vinnytsia-compare/schedule.ps1`, with `-Remove` to delete the task). Runs are missed while
  the PC is off or asleep; the report's hours per day show how much was covered.
- **Report:** `npm run vinnytsia-report -- --pc` reads the local file (same summary and stop rule);
  `--remote` stays for the live table.
- **Worker:** remove the `*/15` trigger and its dispatch in `index.ts` (deploy on the user's go), so it
  stops storing error rows. The job code stays (tests keep covering it; feature 3 will need the
  Svitlobot client). The 2 error rows in the live table stay; they are harmless.
- **Tests:** the D1 stand-in against the job's existing test cases; the report's `--pc` argument.
- **Stop rule unchanged:** 3 agreeing days in a row, or 7 days; then remove the task (replaced by the GitHub Actions runner below; `schedule.ps1` is deleted).

## GitHub Actions runner (user 2026-12-19: «not local», chose GitHub Actions; approved «Approve»)
Replaces the PC task (never created). Facts: the repo `GrappurA/svitlomap` is public (Actions minutes
free); scheduled workflows run only from the default branch `main`, which stops at `2a2b1cf`, 40
commits behind `ux-fixes` (`main` can fast-forward). Unknown until the first run: whether svitlo.live
answers GitHub's servers (it refuses Workers, answers the user's PC).
- **Storage: the live D1 table** `vinnytsia_compare` (exists since migration 0002), written through
  Cloudflare's D1 HTTP API (`POST /accounts/{account}/d1/database/{id}/query`). New
  `scripts/vinnytsia-compare/http-d1.ts`: the same small D1 surface as `sqlite-d1.ts`, one HTTP call per
  statement (about 5 per run). The comparison, dedup and 21-day cleanup stay the tested Worker code.
  The report reads it with `npm run vinnytsia-report -- --remote` (as before).
- **Runner:** `run.ts --d1` uses `http-d1.ts` with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`
  from the environment and the database id from `wrangler.toml`; without `--d1` it keeps the local
  SQLite file (for manual tests). Prints its result line; on error exits non-zero (the run shows red in
  GitHub). `schedule.ps1` is deleted.
- **Ends by itself:** the workflow sets `COMPARE_UNTIL` (7 days after the first run); later runs print
  «comparison period over» and do nothing. Disabled for good (or deleted) after the result is written.
- **Workflow** `.github/workflows/vinnytsia-compare.yml`: `schedule: */15 * * * *` plus a manual
  «Run workflow» button; `ubuntu-latest`, Node 24, `npm ci` with npm cache, then `node
  scripts/vinnytsia-compare/run.ts --d1`; `timeout-minutes: 5`, `permissions: contents: read`, one run
  at a time. GitHub may start scheduled runs late or skip some under load; the report shows hours covered.
- **Secrets (the user makes them; Claude never types tokens):** a Cloudflare API token with only
  «Account → D1 → Edit», saved as GitHub secret `CLOUDFLARE_API_TOKEN`, and the account id as
  `CLOUDFLARE_ACCOUNT_ID`.
- **The Worker must stop writing first**, or its 403 error rows and GitHub's rows alternate in the same
  table. Deploy commit `0447ed4` and later (no `*/15`) from a clean worktree with `data/out` copied in, as
  in earlier deploys, so the other session's unfinished feature 5 work is not shipped.
- **Clean start:** delete the Worker's error rows from the live table (`DELETE FROM vinnytsia_compare`,
  2-3 rows, all 403 errors) just before the first GitHub run.

### Steps
1. `http-d1.ts`, `run.ts --d1`, `COMPARE_UNTIL`, workflow file, delete `schedule.ps1`; tests for
   `http-d1.ts` with a fake fetch (request shape, params, errors) and for the end date. Commit.
2. Deploy without `*/15` from a clean worktree (user's go), check the trigger list says only `*/10`.
3. Push `ux-fixes` and fast-forward `main` to it (user's go; `main` then equals what is live plus this
   job). Nothing else changes on GitHub.
4. User creates the token and the two secrets.
5. Delete the error rows; start one run by hand («Run workflow»); check the log line and 2 rows
   (`npm run vinnytsia-report -- --remote`). If svitlo.live answers 403 here too: stop and report.
6. Read the report daily; at 3 agreeing days or after 7, write the result into data-sources.md and
   disable the workflow (user's go).


### Consequence for feature 3 itself
svitlo.live refuses the Worker, so the round-3 rule «switch to svitlo.live when Svitlobot fails» cannot
work from the Worker either. That needs a new decision before feature 3 is planned (another backup,
svitlo.live's permission, or no backup). The comparison still answers which source is right.

## GitHub Actions runner: step 1 built (2026-12-19, not pushed, not deployed)
Built in its own session (branch `claude/vinnytsia-gh-runner-5e1479`, commit `b850fb5`, fast-forwarded into
`ux-fixes`); the plan is the section «GitHub Actions runner» above. What exists:
- `scripts/vinnytsia-compare/http-d1.ts`: D1 surface (`prepare/bind/first/all/run`) over
  `POST /accounts/{id}/d1/database/{db}/query`; rows from `result[0].results`; errors for non-ok HTTP and
  `success:false`; the token only in the header, never in a message.
- `run.ts --d1`: token and account id from `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID`, database id
  read from `apps/worker/wrangler.toml` (`d1-config.ts`); prints the result line only; non-zero exit on
  error. Without `--d1`: the local SQLite file as before. `COMPARE_UNTIL` (`end-date.ts`, last Kyiv day
  included): later days print «comparison period over» and exit 0 without fetching.
- `.github/workflows/vinnytsia-compare.yml`: `*/15` + manual run, Node 24, `npm ci --ignore-scripts
  --omit=dev` (checked in a clean copy: the workspace link `@svitlomap/shared` still resolves),
  `COMPARE_UNTIL: "2026-12-26"`, 5 min timeout, `contents: read`, one run at a time.
- `schedule.ps1` deleted. Tests: `http-d1.test.ts`, `compare-end-date.test.ts`, and the job over a fake D1
  API in `vinnytsia-compare.test.ts` (763 tests pass, type check clean, local run works).
- **Step 2 done 2026-12-19:** deployed `72c7a59` from a clean worktree (with `data/out`) as Worker version
  `8b8ee081-2f4a-4e41-b70c-8e8111f935f8`; triggers now only `*/10`; every live file matches the build;
  site and `/api/schedule` answer. Rollback: `npx wrangler rollback ea168b80-16a6-4faf-bbe8-81f759f37306`
  in `apps/worker` (that version has the `*/15` trigger again).
- **Not done (each waits for the user's go):** push and fast-forward `main`, the
  token and two secrets, deleting the error rows, the first manual run. `--d1` was never run against the live database.

- **Step 3 done 2026-12-19** (user: «Push and start runner»): `main` fast-forwarded to `ux-fixes`
  (`d1ce55d`) and force-pushed with lease together with `ux-fixes` (new on GitHub) and `zone-fixes`
  (history-rewrite plan step 6). Before the push: every branch commit uses the noreply address or
  Claude's, and no branch holds the old subdomain. The workflow is now on `main`, so scheduled runs start;
  they fail until the secrets exist. Next: step 4 (user makes the token and two secrets), then step 5.
- **Step 4 done 2026-12-19:** user made the token (D1 Edit only, no IP filter) and both secrets.
  Step 5 started: the 2 Worker error rows (403, 08:45 UTC) deleted from the live table; the table is empty.
  Next: the user starts «Run workflow», then check the log line and the report.
- **Step 5 result 2026-12-19, 13:28 UTC: svitlo.live answers GitHub's runners with HTTP 403 too.** The
  run itself works (secrets, D1 HTTP writes, report): 2 rows, both `error` «svitlo.live: HTTP 403».
  Stopped here as the plan says. The scheduled workflow keeps running every 15 min and only writes
  error rows (deduplicated into the same rows) until it is disabled. svitlo.live answers only the
  user's PC so far (likely a block on data-centre addresses). Needs the user's decision: see «Open
  questions for the user».

## Decision 2026-12-19: Svitlobot only (user: «Svitlobot only»)
svitlo.live refuses both the Worker and GitHub (403). The comparison is dropped; feature 3 uses
**Svitlobot as its only hours source**, with no backup. If Svitlobot fails: feature 4 rules (old hours
up to 3 days with the red banner, then grey) plus a Worker error log.

## Plan: wind down the comparison (approved 2026-12-19, full version incl. step 4; code done, see «Wind-down result»)
1. **User:** disable the workflow in GitHub now (Actions → Vinnytsia compare → ⋯ → Disable workflow),
   so the error rows stop before step 3 lands.
2. **Keep** what feature 3 needs: `packages/shared/src/{hour-slots,svitlobot-parse}.ts`,
   `apps/worker/src/vinnytsia/svitlobot-client.ts`, `fetch-text.ts`, the Svitlobot fixtures and their tests.
3. **Remove** comparison-only code and its tests: `.github/workflows/vinnytsia-compare.yml`,
   `scripts/vinnytsia-compare/`, `scripts/admin/vinnytsia-{compare-report,report-text}.ts`, the
   `vinnytsia-report` npm script, `packages/shared/src/{svitlolive-parse,hours-compare}.ts`,
   `apps/worker/src/vinnytsia/{svitlolive-client,compare-job}.ts`, `apps/worker/src/db/vinnytsia-compare.ts`,
   and the tests `http-d1`, `compare-end-date`, `vinnytsia-compare`, `vinnytsia-report` (the Svitlobot parts
   of `vinnytsia-hours.test.ts` stay). Exports in `packages/shared/src/index.ts` follow. Also the empty
   untracked `voe-client.ts`.
4. **Live table** `vinnytsia_compare`: a migration `0003` drops it (and `schema.sql` follows), applied
   remote on your go. Its rows are only 403 errors.
5. Tests, type check, build; commit on `ux-fixes`; push `main` = `ux-fixes` (plain fast-forward, no
   force) on your go. No Worker deploy needed (the Worker no longer imports the job), but the next
   deploy carries it anyway.
6. Docs: «Svitlobot only» into data-sources.md and next-features-plan.md (feature 3 decisions); the
   round-3 «svitlo.live backup» rule marked as replaced. **You delete the Cloudflare token «Vinn»**
   (Profile → API Tokens), since nothing uses it after this; the two GitHub secrets can go too.

Done by Claude alone (small, one module area); no subagent.

## Open questions for the user
- Deployed on its own (user, 2026-12-19: «Commit and deploy»).
- PC runner: local file chosen, then replaced by GitHub Actions (user: «not local»; plan approved).
- svitlo.live blocks the Worker: ask svitlo.live for access, run the comparison from somewhere svitlo.live
  allows (e.g. the user's PC on a schedule), compare Svitlobot against another backup, or drop the
  comparison and the trigger.

## Wind-down result (2026-12-19)
- Removed: the workflow, `scripts/vinnytsia-compare/`, the two admin report scripts and the `vinnytsia-report`
  npm script, `svitlolive-parse`, `hours-compare` (and their exports), `svitlolive-client`, `compare-job`,
  `db/vinnytsia-compare.ts`, tests `http-d1`, `compare-end-date`, `vinnytsia-compare`, `vinnytsia-report`,
  the svitlo.live parts of `vinnytsia-hours.test.ts`, the svitlo.live fixture, the empty `voe-client.ts`,
  the PC-runner comment in `wrangler.toml`. Kept: the Svitlobot reader, fixtures and tests.
- Migration `0003_drop_vinnytsia_compare.sql` (drops the table and its indexes); `schema.sql` no longer
  has the table. Applied locally. **Remote: waiting for the user's go.**
- 769 tests pass, type check clean, web build OK. No Worker deploy (the next deploy carries it).
- **User to do:** disable/delete the workflow in GitHub if not yet; delete the Cloudflare token «Vinn»
  (Profile → API Tokens); delete GitHub secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
