# Phase 3 plan: reports and added places (approved 2026-12-13)

**Done when:** tests show reports override the schedule correctly, and on the user's phone a
power report, a socket report and an added place each work end to end.

The product rules agreed with the user are in [decisions.md](decisions.md), "Phase 3".

## Choices beyond the design round (answered 2026-12-13)
1. A report is stored at a building's position, never at the phone's. From a saved line, that is
   the nearest building of the line's subqueue within 300 m; with none, the report is refused.
2. A building with several subqueues: a report on it applies to all of them.
3. Grey buildings (no subqueue) can be reported, see "Unknown buildings" below.
4. Tapping a building opens a popup (status, report buttons, «Шукати звідси»); a tap on empty
   ground still sets the point "nearest" is measured from.
5. Lone reports show as a small marker on the map and in the popup.
6. A «не працюють» place turns red on the map.
7. Address results show confirmed reports; saved line cards do not (a line has no position).
8. Adding a place does not require being near it.
9. Left to the assistant: read limits wait for Phase 5 (deploy). Phase 3 limits writes and lets
   `GET /api/reports` be cached for 30 seconds.

## Unknown buildings (confirmed 2026-12-13)
The user's rule: 5 or more people reporting an unknown building as powered turn it green. The
plan fills the gaps like this:
- 5 devices within 30 minutes, more than the opposing side.
- The same for «немає», which turns it red.
- Only that building changes: with no subqueue, nothing spreads to neighbours.
- It ends after 1 hour unless renewed. Fewer than 5 shows as unconfirmed.
- The server can only check that the phone is within 300 m of the point sent, because grey
  buildings are not in its tables. The report keeps the building id; `subqueue` is empty.

## Report rules (pure, `packages/shared`)
For a target point and subqueue, take power reports with that subqueue within 300 m.
- Each device counts once, with its newest report.
- Reports older than 60 minutes, or made before the last scheduled switch, are ignored.
- A side wins with more votes than the other and at least 2 devices within 30 minutes of each
  other.
- A tie of 2 or more on each side is "disputed": schedule colour, with a label.
- An override ends when fewer than 2 of the winning reports (5 for unknown buildings) are under
  60 minutes old, or at the next scheduled switch if earlier.
- Anything else with reports is "unconfirmed": schedule colour, report shown with its age.

Socket reports: the newest one per place wins and lasts 3 hours. «працюють» makes the place count
as powered; «не працюють» removes it from «Де зарядитись». It outranks power reports and the
schedule. The distances, times and vote count live in one settings module.

## Data and API
New D1 tables, `CREATE TABLE IF NOT EXISTS` so a re-import keeps them:

| Table | Columns |
|---|---|
| `reports` | kind (power, socket), value, subqueue, building_id, lat, lon, place_id, device_hash, created_at |
| `user_places` | id, name, category, lat, lon, subqueues, device_hash, created_at |
| `rate_hits` | key (hashed device or IP), action, created_at |

`houses` gets an index for nearest-building lookups. The cron job deletes reports and rate rows
older than 24 hours.

| Endpoint | Does |
|---|---|
| `GET /api/reports` | Active reports and user places. Devices appear as per-response numbers, never as IDs |
| `POST /api/reports` | Checks the phone is within 300 m of the target, then drops the phone position |
| `POST /api/places` | Name (up to 60 characters), category, point; subqueues from buildings within 30 m |

- Device ID: random, kept on the phone; the server stores only its hash.
- Limits: one power report per spot per device per 5 minutes; 10 reports an hour per device and
  30 per IP; 5 added places a day per device. IPs are hashed with a daily salt.
- POST bodies are size-capped and validated. Request logs must not record positions.
- Phone position can be faked; this is accepted for the beta.

## Main technical risk: recolouring buildings
Overrides apply within 300 m, but building colours are one paint rule per subqueue over a 15 MB
file. The intended way is MapLibre feature state on the loaded building features near a
confirmed report, refreshed as the map moves. Step 1 proves it on a phone-sized map before
anything builds on it. Block zones stay on the schedule.

## Steps
| # | Work | Folder | Who (medium effort) | Why |
|---|---|---|---|---|
| 0 | Contracts, report rules and settings, with tests | `packages/shared` | Main session | Everything builds on it |
| 1 | Prove the building recolouring | `apps/web/src/features/map` | Opus 5.5 | Main risk |
| 2 | Tables, endpoints, limits, cleanup, tests | `apps/worker` | Opus 5.5 | Public writes, abuse and privacy |
| 3 | Map: overrides, unconfirmed markers, building popup | `apps/web/src/features/{map,reports}` | Opus 5.5 | Touches the heavy layer and tap handling |
| 4 | Socket reports, saved line reporting, nearest list, one-minute refresh | `apps/web/src/features/{reports,places,lines}` | Sonnet 5.5 | Built on the contracts |
| 5 | Add a place: endpoint, form, «інше», delete command | `apps/worker`, `apps/web`, `scripts` | Sonnet 5.5 | Well scoped, after reports work |
| 6 | Review, then browser check with two devices | all | Main session, one Opus 5.5 reviewer | |
| 7 | Phone test through a tunnel | | Main session and user | |

Steps 1 and 2 run in parallel, then 3 and 4, then 5 to 7. Step 5 waits until reports work.

For step 7 the tunnel filter must allow exactly the two POST paths besides the GET allowlist, and
still block `/cdn-cgi`.

## Not in Phase 3
Timers, push, Telegram (Phase 4). Deploy, read limits, beta (Phase 5). Accounts, CAPTCHA, admin
page, editing places, offline report queue, tomorrow's schedule.
