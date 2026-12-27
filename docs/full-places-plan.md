# Full places plan: «немає місць» (built 2026-12-27, not deployed)

People should not walk to a charging place that has power but no free seat. Visitors report it
with one small button; everyone else sees a few quiet words.

**Done when:** tests show the rules below, and on the user's phone one report marks a place as
full, lowers it in «Де зарядитись», and a «є місце» report clears it.

## Agreed with the user (2026-12-27)
- Reports from people only.
- Subtle: no wall of text.
- Built on the socket reports («розетки працюють / не працюють»).
- One «немає місць» report is enough.

## Why not Google Maps
- The Places API has no field for popular times or live crowds
  (<https://developers.google.com/maps/documentation/places/web-service/data-fields>).
- Its terms (3.2.3) ban scraping, and using Places content with a non-Google map
  (<https://cloud.google.com/maps-platform/terms>).
- Google switched live crowd data off in Ukraine in February 2022. No sign of its return was found;
  this was not checked in Google Maps itself.
- BestTime (paid) starts at $96 a month for 50 places; coverage of Ukraine is not confirmed.

## What people see
**Place popup on the map**
- One small text button under the two socket buttons: «немає місць».
- While the place is marked full, the same button reads «вже є місце».
- No new question, heading or explanation. After a tap: the usual «Дякуємо!» line.

**Status line, in the popup and in «Де зарядитись»**
- Grey words added to the existing line: «є світло · немає місць, 12 хв тому».
- With no live report, nothing is shown. The app never guesses and never says «є місця».

**«Де зарядитись» order**
- A full place stays in the list but goes below the other places of the same colour.
- The nearest 30 are chosen first and reordered after, so a full place is not pushed off the list.

**Map:** colours and icons do not change. Green still means power.

## Rules (approved)
| Rule | Value | Why |
|---|---|---|
| Reports needed | 1 | User's decision |
| Which one counts | The newest, «немає місць» or «вже є місце» | Same as sockets |
| How long it lasts | 45 minutes (sockets: 3 hours) | Seats change faster than sockets |
| Being there | Phone within 300 m, position checked and dropped | Same as sockets |
| Limits | The shared 10 reports an hour per device, 30 per IP | Same as sockets |
| Effect on power | None: not a socket or power report, sends no alerts | Full is not the same as dark |

**Accepted risk:** one false report can lower a place for up to 45 minutes. It cannot hide it, and
the next person there can clear it.

## Data and API
- **No migration.** A new `kind` value, `crowd`, in the existing `reports` table: `on` = there is
  room, `off` = full. The existing index and 24-hour cleanup already cover it.
- `POST /api/reports` accepts the target `{ type: "crowd", placeId }`.
- `GET /api/reports` gets a `crowds` list, shaped like `sockets`. This is one more indexed read per
  uncached request.
- Phones with the old app ignore the new list. The new app treats a missing list as empty.

## Steps
| # | Work | Files | Who |
|---|---|---|---|
| 1 | Types, 45-minute setting, `crowdState`, `full` on `ReportedPlace`, tests | `packages/shared/src/report-{types,settings,rules,index,state}.ts` | Main session |
| 2 | Accept, store and return crowd reports, tests | `apps/worker/src/reports/{validate,accept,feed}.ts`, `db/reports.ts`, `routes/reports.ts` | Main session |
| 3 | Read the list, small button, status words, order, tests | `apps/web/src/state/report-feed.ts`, `app/report-text.ts`, new `app/CrowdButton.tsx`, `features/map/PlacePopup.tsx`, `features/places/{nearest.ts,PlaceItem.tsx}` | Main session |
| 4 | All tests, type check, then the app at 375 px with two devices | all | Main session |
| 5 | Deploy, on the user's separate yes; then the user's phone | `apps/worker` | Main session and user |

No subagents: the change is small and each step needs the one before.

**Where:** a new session, on a branch from `claude/gav-warning-da8dce` (the live code), not from
`ux-fixes`, which must not be deployed. Merge it into `ux-fixes` afterwards. Before a deploy, follow
the map data notes in [session-handoff.md](session-handoff.md).
**Rollback:** the previous Worker version; leftover `crowd` rows are ignored and cleaned up.

## Not in this plan
Three crowd levels, asking people after «Маршрут», push alerts about free seats, hiding full
places, any outside crowd data.

## Result, 2026-12-27 (steps 1-4)
Built on `claude/full-places-e0e93e`, from `fde1a56` (the live code). **Not pushed, merged or deployed.**
`npm test` 1,240 passed (17 new), `npm run typecheck` passes. No migration.

**Checked** in the app at 375 px against a local Worker and database, with two "devices" (two browser
origins with their own storage, phone position faked beside the place):
- The button is under the socket buttons; after a tap the status line gains «немає місць, щойно».
- The second device saw the words in the popup and in «Де зарядитись», where the full place, 10 m away,
  was 30th of 30. Its button read «вже є місце»; one tap cleared the mark for both.
- A socket report does not hide the «немає місць» button.

**Added beyond the plan:** with both a socket and a seats report sent from one popup, «Дякуємо!» showed
twice; the second line is now hidden (`app/crowd.css`).

**Not checked:** a real phone and real location; the 45-minute expiry in the running app (tests only);
offline; dark theme.

**Before a deploy:** the map files built in this worktree matched the live `manifest.json` of all five
cities on 2026-12-27 (`data/out` copied from the `gav-warning-da8dce` worktree). Compare again if
anything has been deployed since.

**Next:** the user's yes to deploy (`apps/worker`, after `npm run build -w @svitlomap/web`), then the
user's phone, then merge into `ux-fixes`.
