# Session handoff

**Phase 1 is built and checked locally (2026-12-13). Phase 2 is not planned or approved.**
Phase 1 is committed on branch `phase-1`, not merged into `main`, not pushed (no remote).

## Phase 2 grilling (in progress, 2026-12-13)
User's answers so far; no plan is approved.
- Phone testing through a temporary Cloudflare tunnel; public deploy only after a small beta.
- A super-small beta may use LOE data; write to LOE if testers report it works well.
- "Powered": over 30 minutes of power left by schedule, or a submitted generator. Under 30 minutes is
  yellow; green, red and grey (unknown) otherwise. Phase 2 supports the generator flag, submitting
  comes in Phase 3.
- A place takes its building's subqueue, else the nearest matched building within 30 m.
- Nearest list: hide places known closed, keep unknown hours; red and yellow stay below, with return time.
- Measure from phone location, a searched address or a map tap; straight line, link to a maps app.
- Full-screen map, button opens the nearest list as a bottom sheet.
- Saved lines on the phone only, named; manual subqueue choice for omitted addresses.
- Offline: app, last schedule, places, all outlines; only viewed background tiles (OpenFreeMap,
  caching terms to check). Show the update time and the source.
- Drop sweet shops and delis from the import.
- Open: whether the beta waits for Phases 3 and 4.

## State
- Imports, Worker and shared rules: see [running.md](running.md). 96 Vitest and 43 Python tests
  pass, type check clean. Nothing from Phase 1 is deployed.
- Results: [data-sources.md](data-sources.md). Phase 0 probe passed and was deleted.
- An Opus review ran; its parser, stale-data, schedule-overwrite, street-id and PDF-order
  findings are fixed.

## Carry into Phase 2
- D1 free reads: each street search scans 1,257 rows. Cache the street list or search on the
  client; add cache headers and rate limits.
- No CORS headers. `/api/places` caps at 500 without saying so; a city box has about 1,900.
- An outage may end at "24:00".
- Manual subqueue choice for addresses LOE's PDF omits.
- Overture sweet shops and delis show as cafes: the user has not decided whether to drop them.

## Rules learned
- LOE's live address lookup blocks bulk use with a bot check. Never call or work around it.
- svitlolviv.org already maps power, so charging places lead ([decisions.md](decisions.md)).

## Not verified
- LOE's permission for any reuse, including the PDF. Ask before going public.
- Several outage intervals on one line, and a published tomorrow schedule, never seen live.
