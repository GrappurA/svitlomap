# Session handoff

**Phase 1 is committed; Phase 2 is built on top and uncommitted (2026-12-13).**
Both are on branch `phase-1`, not merged into `main`, not pushed (no remote). See the last section.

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
- A super-small beta may use LOE data; write to LOE if testers report it works well.
- The plan assumes the beta waits for Phases 3 and 4 (not explicitly confirmed).

All steps are done, uncommitted unless `git log` says otherwise. Checked in the browser at phone size: map, popups,
address search, nearest list, saved lines, opening with the server stopped.
- The web app must be built (`npm run build -w @svitlomap/web`) before the Worker will start.
- Open with the user: sweet shops with possible seating were dropped ("Пампулі", "Майстерня
  Пончиків Львів", "Лігумінка"). Bring any back?

## Phone test (step 7): passed 2026-12-13
The user reports everything worked on their phone. Tunnel, filter and local server are stopped.
Phase 2 is done; Phase 3 is not planned or approved.
- For another test: never tunnel `wrangler dev` directly, `/cdn-cgi/explorer` exposes the
  database; put a GET-only path allowlist in front of it.
- `cloudflared` also runs as the user's own Windows service; leave that alone.
