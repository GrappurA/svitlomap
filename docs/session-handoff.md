# Session handoff

**Everything is on `main` and pushed to GitHub (`GrappurA/svitlomap`, 2026-12-14), including
the zone fixes below.** The live site does not have the zone fixes yet. Older sections that say
"uncommitted", "not merged" or "not pushed" are history.

## Undone (2026-12-14)
Needs the user's PC (import data, Cloudflare login; the cloud session cannot reach either):
1. Rebuild zones: `./.venv/Scripts/python -I -X utf8 scripts/import/zones/run.py`. Check the
   printed `zones.geojson` size (was 0.3 to 0.7 MB; 30 m house ground may grow it) and the look.
2. Build and deploy: `npm run build -w @svitlomap/web`, then `npx wrangler deploy` in
   `apps/worker`. House suggestions need the new `/api/houses` route live.
3. Push contact: `npx wrangler secret put VAPID_SUBJECT` = `mailto:nburov06@gmail.com`.

Not checked:
4. Phase 5 step 7: the user's phone test of the live site, then the invite text.
5. The new buttons, house suggestions and zones on a real phone and real data.
6. Live: sending reports, adding places, alerts, CPU time; offline start; slow first visit.

Decisions for the user:
7. Address: rename the Cloudflare account subdomain (free) or a custom domain. Do it before
   inviting testers: saved lines, alerts and the offline cache are tied to the address.
8. More houses: Overture has no Lviv addresses; the city open data portal
   (opendata.city-adm.lviv.ua) is not checked. Option: give unaddressed buildings their
   neighbours' shared subqueue, shown as an estimate. Not built.
9. Zones do not follow user reports (only buildings do). Left out.
10. False returns: one person with two device IDs can alert subscribers within 300 m (Phase 4).
11. LOE's permission for reuse: ask before going public.

Known gap: a midnight switch shown only in yesterday's schedule does not drop older reports.

## Zone fixes (2026-12-14, merged into `main`, pushed)
- Push subject default is `mailto:nburov06@gmail.com`; the live secret still needs
  `npx wrangler secret put VAPID_SUBJECT` (user).
- `zones/split.py` `split_blocks`: ground within 30 m of each house, holes under 0.3 ha filled.
  76 Python tests pass. Not run on real data: `data/` is on the user's PC. Rerun
  `scripts/import/zones/run.py` there and check zones size and the look.
- More houses: Overture 2026-11-18 has 0 addresses in Lviv. City open data portal not checked
  (host blocked in the cloud session). Neighbour inference not built (needs approval).
- Address: free subdomain rename or custom domain; user to choose before the beta.
- Second round (same branch): house number field with number keyboard, «абв» toggle and
  suggestions from new `GET /api/houses?street=<id>`; round «Де я» button bottom right;
  credits folded into MapLibre's compact ⓘ; «Відгук» button bottom left (opens the About panel);
  a tap outside «Де зарядитись» closes it; houses on several subqueues get "mixed" ground.
  544 Vitest and 78 Python tests, type check and build pass; checked in headless Chromium at
  375px against a local Worker with made-up data (no basemap: tiles blocked in the cloud).
  Not checked: a real phone, the real zones. Needs a Worker redeploy for `/api/houses`.
- Zones not following user reports: left out (would need live recolouring of zone pieces).

## Phase 5 (plan approved 2026-12-14, branch `phase-5`, uncommitted)
Plan: [phase-5-plan.md](phase-5-plan.md). The user added the in-app feedback form at approval.
- Steps 1 to 4 done: `POST /api/feedback`, `npm run feedback`, «Про застосунок» panel, noindex
  (`apps/web/public/_headers`), one buildings download on first visit (`precached-url.ts`).
  539 tests, type check and build pass; checked in the Browser pane at 375px against the local
  Worker. The local D1 has the `feedback` table, emptied after the test.
- Not checked: offline start after this change, a slow first visit, a real phone.
- Step 5 done (2026-12-14): live at <https://svitlomap.<account>.workers.dev>. D1 `svitlomap`
  (EEUR) seeded with streets, houses and places only; new push keys are Worker secrets, subject
  is the placeholder `admin@example.com`.
- Step 6: compression (brotli, buildings 2.3 MB), API answers, feedback write and read, service
  worker install and offline reload pass (headless Edge). The built-in Browser pane fails to
  register the service worker on the live site; Edge does not.
  First cron run fetched today's schedule at 13:40 UTC. Not checked live: sending reports,
  adding places, alerts, CPU time.
- Next: step 7, the user's phone test; then the invite text. Open: the address shows the
  account's subdomain, which the user may want to change before inviting. Nothing committed.

## Phase 4 (plan approved 2026-12-14, done on `phase-4`, 2026-12-14)
Plan: [phase-4-plan.md](phase-4-plan.md). Merged into `main` (not pushed).
- Built: countdown timers, «Сповіщати» switch on saved lines, push handler, Worker routes,
  tables and web push. Opus review done; fixes: 30-day expiry with a daily re-send, retry after
  a failed push, at most one push per line and subqueue per hour, no old service worker.
- Local setup: push keys in `apps/worker/.dev.vars`; new tables applied to the local D1.
- Open: one person with two device IDs can send a false return to subscribers within 300 m.
  Requiring two IP addresses would also block two phones on one Wi-Fi. User to decide.
- Telegram is out of scope; the user means another bot as a data source but has not named it.
- Step 5 passed: the user's iPhone received a return alert over a temporary tunnel (reports
  sent from the PC). Whether the first two sends showed up is unknown. Android not tried.
- Left in the local D1: the user's two test alerts and some test reports.
- Added at the user's request: tap behind «Мої лінії» closes it, «Дім» moves the map home,
  vote buttons hide for 5 minutes, house popups and saved lines list today's schedule.
- Next: Phase 5 (deploy, read limits, beta) after the user approves a plan.

## Phase 3 (plan approved 2026-12-13, built, merged into `main`)
Plan: [phase-3-plan.md](phase-3-plan.md); product rules: [decisions.md](decisions.md).
- Step 0 done: contracts, settings and pure rules in `packages/shared/src/report-*.ts` and
  `geo.ts`; `PlaceCategory` has "other", `Place.source` has "user". 227 tests, type check pass.
- Step 2 done (Opus subagent): `GET`/`POST /api/reports`, limits, cleanup (`src/cron.ts`), new
  tables. New CREATE statements were applied to the local D1. `POST /api/places` is step 5: add
  rate action "place", ids like `user:<uuid>`. Limit checks can be slightly exceeded by parallel
  requests (accepted for the beta).
- Step 1 done (Opus subagent): `useReportOverrides(map, feed, groups, now)` in
  `features/map/use-report-overrides.ts`, not yet wired in. Checked in headless Edge at 375px
  with a made-up feed; not on a phone. Cost with many reports on a slow phone: up to ~140 ms.
- Changed after step 1: an override ends when its second report turns 60 minutes old, not the
  newest (the plan said both; the stricter one was kept).
- Step 3 done (Opus subagent): report feed and sending in `apps/web/src/state/`, texts in
  `app/report-text.ts`, building popup, lone rings, places use reports. 329 tests pass; checked
  in headless Edge at 375px against the local Worker.
- Step 4 done (Sonnet subagent): socket buttons in the place popup, reporting from a saved line,
  reports in the nearest list and address results. 336 tests pass; checked in headless Edge.
  No socket buttons on nearest-list items (too cluttered).
- Step 5 done (Sonnet subagent): `POST /api/places`, «+ Додати місце» inside «Де зарядитись»,
  `npm run places` to list and delete ([running.md](running.md)). 391 tests pass. Choices to
  confirm: 15 places a day per IP; allowed area is the import box (includes some suburbs).
- Step 6 done: Opus review and two-profile check passed. Fixed: IPv6 limited per /64, no salt
  write on refused requests, "unknown" reports cannot recolour a building with subqueues, one set
  of category names. Accepted: per-IP caps reset at Kyiv midnight; refused writes are not counted.
  A saved-line report publishes the house nearest the reporter: the user kept this (2026-12-14).
- Step 7 passed (user, 2026-12-14): phone test over a temporary tunnel; ports 8787 and 8788
  are no longer listening. Left in the local D1: one "power off" row in `reports` (id 1), no
  user places. Next: before the beta, see "Carried forward" (rate limits, map file size).
- The other session's old tunnel and servers were stopped.
- Known gap: a switch at midnight that only yesterday's schedule shows does not drop older reports.

## Redesign (done, merged into `main`)
Plan approved 2026-12-13: [redesign-plan.md](redesign-plan.md). Phase 2 is committed on `phase-1`
(the "uncommitted" notes below are old).
- Step 1 passed: 2659 blocks, 1029 with matched buildings; at 60%, 7% of those stay uncoloured.
- `data/roads.json` downloaded (Overpass); `shapely` installed in `.venv`.
- Steps 2 to 4 done. Added after the first browser look: small or thin blocks with no matched
  buildings take their neighbour's colour (`zones/absorb.py`), else islands clutter the map.
- Tests pass (208 Vitest, 71 Python), build works. Checked in headless Edge at 390px and 320px
  with a made-up schedule: zones, buildings, panels, offline start. The app's Browser pane drew
  no frames while the session had no window.
- Not checked: the user's own phone, the zone-to-building fade mid-way.
- Step 5 review (Opus) done; its two findings (popup under the top controls, no OSM credit offline
  at zone zoom) are fixed. Redesign is complete and committed on `redesign`.

## Picked-place ring (2026-12-13, committed on `redesign`)
«На карті» in «Де зарядитись» now draws a ring around the point until the next map tap
(`features/map/use-highlight-marker.ts`). Type check, 208 Vitest tests and build pass; checked
in the browser pane at 375px. The pulse was off there (reduced motion), so it is unseen.

## Empty zones in large mixed blocks (2026-12-13, fixed and committed)
A 295 ha block around the Znesinnia park was blank: no subqueue had 60%. `zones/split.py` now
colours the ground around houses in the 27 such blocks of 5 ha or more; `zones/output.py` snaps
polygons to the grid so narrow pieces stay valid. `data/out/zones.geojson` is regenerated (about
300 to 720 KiB). 74 Python and 208 Vitest tests and the build pass.

## State
- Imports, Worker and shared rules: see [running.md](running.md). 190 Vitest and 56 Python tests
  pass, type check clean. Nothing is deployed.
- Results: [data-sources.md](data-sources.md). Phase 0 probe passed and was deleted.
- An Opus review ran; its parser, stale-data, schedule-overwrite, street-id and PDF-order
  findings are fixed.

## Carried forward
- D1 free reads and rate limits: rate limits are still to do before the beta.
- `buildings.geojson` (15 MB) is downloaded twice on first visit and again after each import.
  Check that Cloudflare compresses it; vector tiles would be the longer-term answer.

## Rules learned
- LOE's live address lookup blocks bulk use with a bot check. Never call or work around it.
- svitlolviv.org already maps power, so charging places lead ([decisions.md](decisions.md)).

## Not verified
- LOE's permission for any reuse, including the PDF. Ask before going public.
- Several outage intervals on one line, and a published tomorrow schedule, never seen live.
- Phase 2: the update-on-next-start behaviour and the location retry.

## Phase 2 (plan approved 2026-12-13)
Rules and steps are in [phase-2-plan.md](phase-2-plan.md). User's decisions beyond the plan:
- An ultra-small beta runs on LOE data before LOE is asked, to learn whether it is worth their
  time (confirmed 2026-12-13). Write to LOE if testers report it works well.
- The beta waits for the finished product: 7 testers across Lviv (confirmed 2026-12-13).

All steps are done, uncommitted unless `git log` says otherwise. Checked in the browser at phone size: map, popups,
address search, nearest list, saved lines, opening with the server stopped.
- The web app must be built (`npm run build -w @svitlomap/web`) before the Worker will start.
- Sweet shops with possible seating ("Пампулі", "Майстерня Пончиків Львів", "Лігумінка") stay
  dropped (user, 2026-12-13).

## Phone test (step 7): passed 2026-12-13
The user reports everything worked on their phone. Tunnel, filter and local server are stopped.
Phase 2 is done; Phase 3 is not planned or approved.
- For another test: never tunnel `wrangler dev` directly, `/cdn-cgi/explorer` exposes the
  database; put a GET-only path allowlist in front of it.
- `cloudflared` also runs as the user's own Windows service; leave that alone.
