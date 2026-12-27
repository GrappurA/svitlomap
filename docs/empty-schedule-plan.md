# Plan: LOE published no schedule (LIVE 2026-12-24)

**What happened (2026-12-24):** from 00:00 Kyiv LOE's items 238 (today) and 256 (tomorrow) answer 200 with an empty
`rawHtml`. The reader calls that `unparseable`, and at 00:50 the owner got an alarm that reads like a fault of ours.
Checked at 10:11: the ids have not moved, and the newest schedule in LOE's archive is for 23.12 (as of 16:03, all 12
subqueues with power). LOE's archive has a schedule for every day from 2026-11-20 to 12-23 and for almost none from
10-01 to 11-19, so empty days can come back in long runs.

**Rule that stays:** an empty page is not «no outages». Ukrenergo announced cuts in most regions for 24.12 and
LOE said nothing we could find. Hours stay unknown, the map stays as it is, no pushes are sent about it.

**Done when:** an empty page has its own email and its own line in the app, a real fault still alarms as today,
and a schedule published later is picked up by the next run as now.

## Steps
1. **Tell empty from unreadable.** `packages/shared/src/schedule-parse.ts`: `isEmptySchedule(html)`, true only when no text
   is left after the tags are removed (`""`, `<p>&nbsp;</p>`). Any text we cannot read, a missing `rawHtml` and HTTP
   errors stay faults. `schedule/update.ts` gives the reason `empty` for today's item. It still counts as a failed run.
2. **Email.** `schedule/update-alarm.ts`, `schedule/alarm.ts`, `db/city-fetch-state.ts` (also reads `last_error`):
   - Subject «SvitloMap: ЛОЕ не опублікувало графік». The text says since when the page is empty, that our reader works, and
     what users see.
   - Sent after an hour, as now, but **once per run of empty days**, not every night.
   - When the reason changes between `empty` and a fault, the count starts again, so a real fault
     still sends its own email after an hour, even on the same day.
3. **API.** `routes/schedule.ts`: new optional field `notPublished: true` in `ScheduleAnswer`. Only for Lviv, only when no
   hours are stored for today, the last run's reason is `empty` and that run is under an hour old. It costs one more
   database read, only when today has no hours. No migration: `city_fetch_state` already holds the reason and the time.
4. **App.** `ScheduleBar.tsx`, `schedule-bar-text.ts`: when `notPublished` is set for today's date:
   - no saved hours: «ЛОЕ не опублікувало графік на сьогодні · Джерело: ЛОЕ» instead of «Графік на сьогодні невідомий»;
   - saved hours of an earlier day: the warning banner stays, and the line under it gets the same words.
   Building cards keep «графік невідомий». Older app copies ignore the new field.
5. **Tests:** empty and nearly empty pages, unreadable text still a fault; one email per empty run; empty -> fault and
   fault -> empty; the API field on, off, too old, and for another city; the line with and without old hours, and a
   stored answer from yesterday not showing it today.
6. **Check:** all tests, types, web build, `wrangler deploy --dry-run`, the app at 375 px with an empty answer.
7. **Deploy, only on the user's separate go.**

## Where to build
A new worktree and branch from `claude/street-search-fixes-2` (`1a2dfb8`), which is what is live. **Not the main folder:** its
uncommitted Чернівці code is on hold. `data/out` is not in git: before a deploy, compare the built data files with the
live ones, they must not change. Rollback: version `83806e3e-716c-402c-a2d9-0ac9e42c7251`.

By the project rule, built in a new session once approved. No subagents: a small change in linked files.

## Not in this plan
- Reading LOE's Telegram pictures or other sites to guess today's hours.
- The other cities: their hours come from Світлобот.
- Showing yesterday's hours to someone who has none saved on the phone.

## Choices, confirmed by the user 2026-12-24
1. One email per run of empty days, not one a day.
2. The app says «ЛОЕ не опублікувало графік на сьогодні».

## Result, 2026-12-24 (branch `claude/loe-empty-schedule-bcf886`, from `1a2dfb8`)
Steps 1-6 are done. Not pushed, merged or deployed; no live database writes.

**Built:** `isEmptySchedule`; reason `empty` for today's item; the «ЛОЕ не опублікувало графік» email, once per run of
empty days; `notPublished` in `/api/schedule`; the line under the city name.
- A page with a picture or an embedded file but no text is **not** counted as empty: something was published that we
  cannot read, so it stays `unparseable`. This goes a little beyond step 1's wording.
- The count restarts when the reason changes between `empty` and a fault. So one HTTP error in the middle of empty days
  means a second «не опублікувало» email after another hour of empty pages.
- The live row says `unparseable` now, so the first runs after a deploy restart the count and one new email comes an hour later.

**Checked:** 1074 tests and the type check; web build; `wrangler deploy --dry-run`; the built data files of all five cities
have the same names (content hashes) as the live ones; local Worker read LOE's real empty page; app at 375 px with no
saved hours and with yesterday's hours. **Not checked:** a real phone, the email actually arriving, Python tests (no
Python changed).

**Deployed 2026-12-24** (step 7, on the user's go) as Worker version `af542ac5-ded6-4b6e-9229-3e202e081463`; app code only,
no database writes. Checked live: the data file names of all five cities, `notPublished` for Lviv after the 09:00 UTC run,
hours of the other four, the line at 375 px, the service worker activating in headless Edge (it fails to register inside
the app's built-in browser pane only). The new email is due about 10:00 UTC (12:00 Kyiv) if the page stays empty.
Rollback: `npx wrangler rollback 83806e3e-716c-402c-a2d9-0ac9e42c7251` in `apps/worker`.
