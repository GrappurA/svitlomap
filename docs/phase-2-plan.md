# Phase 2 plan (approved 2026-12-13)

**Done when:** on the user's phone, through a temporary tunnel, "Де зарядитись" lists a powered
place nearby with a route link, a saved line shows its status, and the app still opens in
airplane mode with the last known state.

## Status rules
| Status | Meaning |
|---|---|
| Green | Power by schedule for more than 30 minutes, or a submitted generator |
| Yellow | Power now, outage starts within 30 minutes |
| Red | Outage now; show when power should return |
| Grey | Unknown: no subqueue, or no schedule for today |

- A building with several subqueues takes their colour if they agree, else it is striped.
  A place in such a building takes the worst status, and grey if any of them is unknown.
- A place takes the subqueue of its building, else of the nearest matched building within 30 m.
- Late in the evening, tomorrow is not considered: status follows today's schedule only.
- The generator flag is supported now; users submit it in Phase 3.

## Screens
- Full-screen map: coloured buildings, places on top, "Де зарядитись" button.
- Bottom sheet: nearest places, ordered green, grey, yellow, red. Places known closed are hidden,
  unknown hours say "години невідомі".
- "Nearest" is measured from phone location, a searched address or a map tap. Straight line;
  the route opens in the phone's maps app.
- Saved lines: named (Дім, Робота), kept on the phone, power now and next outage. A subqueue can
  be picked by hand for addresses LOE omits.
- Everywhere: time of the last successful schedule fetch and the source (ЛОЕ).

## Data and hosting
- The Worker serves the built app and the API from one origin (no CORS). This replaces Pages in
  [architecture.md](architecture.md).
- Buildings, places and streets are static files; only the schedule and address lookup hit D1.
  That avoids the 500-place cap and the per-search row reads.
- Offline: app, last schedule, places, streets, all outlines (about 2 MB compressed), and only
  the background tiles already viewed. Picking a new address offline is not supported.
- Background map: OpenFreeMap. Check its terms on caching in step 0.

## Steps
| # | Work | Folder | Who (medium effort) | Why |
|---|---|---|---|---|
| 0 | Contracts: status rules with tests, types, web app skeleton, tile terms | `packages/shared`, `apps/web` | Main session | Everything builds on it |
| 1 | Import: place to subqueue, `places.json` and `streets.json`, address coordinates, drop sweet shops and delis | `scripts/import` | Sonnet 5.5 | Well scoped |
| 2 | Worker: `/api/schedule`, coordinates in `/api/address`, cache headers, serve the app | `apps/worker` | Sonnet 5.5 | Small and well scoped |
| 3 | Map and building colours | `apps/web/src/features/map` | Opus 5.5 | 15 MB layer must stay smooth on a phone |
| 4 | Nearest list, search, saved lines | `apps/web/src/features/{places,search,lines}` | Sonnet 5.5 | Built on the contracts |
| 5 | Offline and installable app | `apps/web` | Sonnet 5.5 | Standard |
| 6 | Review, run locally, check in the browser at phone size | all | Main session, one Opus 5.5 reviewer | |
| 7 | Tunnel and phone test | | Main session and user | |

Steps 1 and 2 run in parallel, then 3 and 4 in parallel, then 5 to 7.
`cloudflared` must be installed for step 7; ask before installing it.

## Not in Phase 2
Reports, adding places or generators, alerts, Telegram, public deploy, rate limits, routing,
tomorrow's schedule.

## Beta (later)
Assumed to start after Phases 3 and 4, invite-only and unlisted, with the same app as real users.
Write to LOE if testers report it works well.
