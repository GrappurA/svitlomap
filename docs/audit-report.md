# Audit report, 2026-12-20

Read-only audit of branch `ux-fixes` at `9543fed` by one Opus 5.5 subagent. The main session then
read the code behind F1-F8 and measured F1 again. **Nothing is fixed yet.** Nothing was sent to the
live site, the production database or the schedule providers.

**Result:** no critical bug; 1 high, 4 medium, 3 low.

| | Problem | Severity | How sure |
|---|---|---|---|
| F1 | Refused reports are not counted and cost many database reads | High | Cause measured; the outage itself is inferred |
| F2 | Nobody is told when the Lviv schedule source breaks | Medium | Read in code |
| F3 | One person can fill all 500 alert places | Medium | Cap run in a test; duration read in code |
| F4 | A push group that fails every queue delivery is lost | Medium | Lost claim run in a test; trigger read in code |
| F5 | «Завтра» in «Мої місця» follows the open city | Medium | Read in code |
| F6 | Spam can push real added places out of the app | Low | Read in code |
| F7 | Empty link and missing credit in «Про застосунок» | Low | Read in code, failing test |
| F8 | Reports on grey buildings are accepted anywhere | Low | Read in code |

Suggested order: F1, F2, F4, F3, F5, then the rest.

**Tests:** `npm test` 832 passed, 1 failed (the known CC BY 4.0 credit). `npm run typecheck` clean.
Python: 140 pass with the repo's `.venv`; the system Python gives 6 errors because it has no `shapely`.

## F1. Refused reports are not counted and cost many database reads (high)
**Where:** `apps/worker/src/reports/accept.ts:45-73`, `findHousesNear` in
`apps/worker/src/db/targets.ts:8`, index `houses_position` in `apps/worker/schema.sql:65`.

- The hourly caps count stored reports only. In a test, 300 refused reports in a row all reached the
  house lookup and wrote nothing to `rate_hits`.
- The index narrows by latitude only, so a saved-line report reads a strip across the whole city:
  2,456 index rows at central Lviv (measured on a copy of the local database).
- About 2,000 such requests would use the free plan's 5 million daily reads. The remaining brake is
  600 requests a minute per IP, so one IP needs about 4 minutes.
- D1 would then refuse queries until the daily reset: no fresh schedules and no pushes, in both cities.
- The caps are also checked before the insert, so parallel requests can slip past them.

**Fix:** count every attempt before the lookup, with a lower per-IP limit for POST. Make the lookup
cheap with a grid-cell column and index.

## F2. Nobody is told when the Lviv schedule source breaks (medium)
**Where:** `apps/worker/src/schedule/update.ts:38-40`, `apps/worker/src/cron.ts`; compare
`apps/worker/src/vinnytsia/hours-job.ts:59`.

- If LOE changes its page or stops answering, the run only logs a warning and writes `fetch_state`.
  Вінниця emails the owner after an hour of failures; Lviv does not.
- Users see old hours, then grey, and get no schedule pushes until someone complains.
- If only some subqueues become unreadable, the run still counts as a success.

**Fix:** use the same email for Lviv, also when today has unknown subqueues for several runs in a row.

## F3. One person can fill all 500 alert places (medium)
**Where:** `apps/worker/src/alerts/accept.ts:27-30`, `totalAlerts` in
`packages/shared/src/alert-types.ts:71`, `apps/worker/src/push/send.ts`.

- A push address only has to look right and be on a known push host; nothing tests it. A test stored
  500 made-up alerts from 10 IPv6 /64 networks, and every later request was refused.
- IP limits count a /64. One /48 holds 65,536 of them, so the 60-a-day limit does not help.
- Only a 404 or 410 from the push service removes an alert. Others stay until they expire after 30 days.
- Without abuse, 500 is still a hard ceiling: the next real user just sees a limit refusal.

**Fix:** count IPv6 by a wider network, send a test push on sign-up and drop refused addresses, and
warn the owner as the total nears the cap.

## F4. A push group that fails every queue delivery is lost (medium, rare)
**Where:** `apps/worker/src/push/deliver.ts:46`, `apps/worker/wrangler.toml:31-36`,
`apps/worker/src/db/push-claims.ts`.

- A delivery that fails before sending is tried 4 times, 30 seconds apart, so about 2 minutes of
  database trouble is enough. There is no dead-letter queue, so the group is then dropped.
- Its claim stays held and the cron treats the push as sent. In a test, 5 later cron runs did not
  queue it again.
- Up to 5 pushes (an outage warning or tomorrow's schedule) go missing, with no line in the summary log.

**Fix:** let the cron undo claims held for more than about 10 minutes, or add a dead-letter queue
whose consumer undoes them.

## F5. «Завтра» in «Мої місця» follows the open city (medium)
**Where:** `apps/web/src/features/lines/SavedLines.tsx:17` and `:56`, `apps/web/src/app/App.tsx:57`
and `:193`.

- Cards take hours from their own city, but the switch looks only at the open city. With Lviv open and
  its tomorrow unpublished, «Завтра» is off for a saved Вінниця address that already has its tomorrow.
- Tapping that address's "tomorrow" push then shows **today's** hours. The same happens the other way round.

**Fix:** enable «Завтра» when any saved address's city has tomorrow; other cards say it is not
published yet.

## F6. Spam can push real added places out of the app (low)
**Where:** `FEED_CAPS` in `apps/worker/src/db/reports.ts:5`, `apps/worker/src/db/cleanup.ts`.

The app gets only the newest 1,000 added places, and they are never cleaned up. Someone with several
networks can push out all the genuine ones, and nothing tells the owner.

**Fix:** the wider IPv6 count from F3, and an email when many places arrive in a day.

## F7. Empty link and missing credit in «Про застосунок» (low)
**Where:** `apps/web/src/features/about/about-cities.ts:8,16,23`.

- The Вінниця text has a link with no text and no address, where the CC BY 4.0 credit was. Keyboard and
  screen-reader users can still reach it. The credit is a licence condition, not only a failing test.
- `BETA` is an empty paragraph, and the Lviv text has no full stop before «Місця».

**Fix:** put the licence name and address into the link, and remove the empty paragraph. The user
wrote these texts, so the wording is theirs to decide.

## F8. Reports on grey buildings are accepted anywhere (low)
**Where:** `apps/worker/src/reports/accept.ts:29-33`, `buildingSpots` in
`apps/worker/src/reports/placement.ts:16`.

A report on a building with no subqueue skips the house check, so invented buildings anywhere in the
world are stored and take room in the feed (2,000 reports). Colouring a real grey building still
needs 5 devices.

**Fix:** refuse positions outside the service areas.

## Checked and found sound (by the subagent)
- Hours: unclear schedule text becomes "unknown", never "power on"; 24:00, midnight, Kyiv dates and
  clock changes are right; old hours are labelled with their date.
- Cities: schedules, alerts, cache keys and offline copies stay apart.
- Pushes: overlapping runs and double deliveries send once; gone phones are removed; removing an
  address turns its alert off first.
- Security: SQL values are bound, no raw HTML, push requests go only to known hosts, request bodies
  are size-limited and strictly checked, device and IP are hashed, no secrets in tracked files.
- Data: `schema.sql` matches the migrations; old rows are deleted hourly.
- Page: missing files give 404 and the automatic reload stops after two.

The main session also checked the street search for the F1 problem: its parameters are strict and
its answers are cached, so it is not open to the same drain.

## Not covered
- The live site, production database, real Cloudflare limits and CPU times, and real phones.
- The Python import scripts, beyond their tests and what their DELETE statements target.
- The install and location guides, and any visual or screen-reader check.
- Suspected, not verified: Svitlobot's file seems to cover Monday to Sunday, so Вінниця may have no
  "tomorrow" on Sundays.
- Suspected, not verified: the feed may briefly miss your own new report, because its cache is
  cleared in the background.
