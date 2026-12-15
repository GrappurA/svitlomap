# Оброшине plan

Status: **approved, built and live 2026-12-15, Worker version `d34e15cb`, commit `88991fc` on branch `obroshyne`.**
Result at the end.
The user chose to skip grilling. Points marked **(default)** were not discussed: they are my
choice and easy to change.

## Підчерга: 4.2 (settled 2026-12-15)
LOE's PDF says 4.1 for every house, but the village is on **4.2**: LOE's live lookup gives 4.2 for
both streets read (Козацька, 61 records; Самбірська, 79), and the user reports the power went off
around 06:00 that day, when 4.2 was due (4.1 was due at 08:30). Other streets were not checked.
The village list carries 4.2 and it replaces the PDF's value for the whole village. The import
prints both values, as a reminder to check again when LOE issues a new PDF.

## Goal
Оброшине works like Lviv: address search, coloured map, charging places, reports and schedule
alerts. Other villages stay out, but the code takes a list, so another one can be added later.

## What we know (checked 2026-12-15)
- LOE's list (`data/gpv_rows.json`): 59 streets, 1,135 houses, every one on one підчерга (4.1 there, really 4.2, see above). (The
  only other row, 6.1, is a garage, which the import skips.)
- 35 of the streets share their name with a Lviv street.
- OpenStreetMap has the village boundary (relation 4243971): 23.8365-23.8875 E,
  49.7719-49.7970 N. It holds 2,330 building outlines, only 63 with a house number.
- Our buildings, places and roads start at about 23.89-23.90 E, so none cover the village.
- Both Overpass servers failed during the check; the OpenStreetMap API answered.

## What the user will see
1. **Search:** «вулиця Шевченка Т. (Оброшине)». Typing «Оброшине» also finds its streets. Lviv
   names, street ids and saved addresses stay the same.
2. **Map:** every building inside the boundary is 4.2 and follows its schedule. This is an
   assumption, because most outlines have no address; both LOE sources give one підчерга throughout. The building popup
   does not mention it. **(default)**
3. **Zoomed-out zones:** coloured blocks as in Lviv. Open fields with no buildings stay plain.
4. **Places:** cafes, restaurants and libraries in the village, with 4.2. Places can be added there.
5. **Reports:** work from a tapped building, and from a saved address when standing nearby.
6. **Schedule alerts:** work for every saved address.

7. **Marking the house** (the user's idea, 2026-12-15): most houses there have no known position,
   so «світло повернулося» alerts and flying home would not work. A saved address without one,
   in Lviv too, shows «Позначити будинок на карті»:
   - The panel closes and the map asks to tap the house. «Де я» stays on screen: it flies to
     where the person stands. Someone who is not at home finds the house on the map instead.
   - A tap on a building rings it and asks «Це ваш будинок?» with «Так» and «Обрати інший». A tap
     and not a hold, as in adding a place: the map is in a picking mode, so nothing is set by accident.
   - Empty ground does nothing. A building on another підчерга is refused with a short message:
     it is the wrong house, or alerts there would not match. A grey building is accepted. **(default)**
   - The same button, as «Змінити будинок», corrects a mark made by hand. **(default)**
   - The middle of the building is saved, never the phone's position. It stays on the phone,
     and goes to the server only with «Сповіщати» on, as «Про застосунок» already says.

## How it is built
No change to the database schema or the Worker's logic.

- **Village list** `scripts/import/common/villages.py`: name, boundary relation, підчерга.
- **Download** `scripts/import/villages/fetch.py`: boundary, buildings, roads and places from the
  OpenStreetMap API into `data/villages/` (gitignored), in small boxes. Overture places for the
  same box, filtered by the usual rules.
- **Streets:** the catalog also reads the village's rows. The village is part of a street's
  identity, so «Шевченка Т.» in Lviv and in Оброшине get different ids. Lviv ids do not change.
  Lviv buildings and the city register are still matched to Lviv streets only.
- **Buildings:** outlines whose centre is inside the boundary get 4.2 and join
  `buildings.geojson`. The 63 with a number also give their house its position.
- **Report points:** the Worker accepts a report only near a listed house with a position. The
  import therefore adds position-only rows to `houses` (`street_id` 0, which no search can reach),
  so that every village outline has one within 25 m. The import stops if the list ever gives the
  village more than one підчерга, because the one-підчерга rule would then be wrong.
- **Zones:** computed for the village on its own and appended, so Lviv's zones do not change.
- **Adding places:** `SERVICE_AREA` becomes a list of two boxes, Lviv and the village.
- **Marking the house:** web app only. New small files in `features/lines/` (the prompt and its
  rules) and a picking mode in `App.tsx` and `use-map-tap.ts`; `tappedBuilding` already gives the
  middle of a building. `line-store.ts` gains "set the point". If alerts are already on, the
  address is sent again at once, so the server learns the position. An added flag on the saved
  address says the point was set by hand; addresses saved before still read correctly.
- **Text:** «Про застосунок» and the app description mention Оброшине. **(default)**

## With the performance work
Built on top of it, so the village gets all of it: the cache fix, less repeated map work, the
separate MapLibre file and the two building files. The import still writes one
`buildings.geojson`; `apps/web/scripts/split-buildings.mjs` splits it at build time. The village's
outlines all have a підчерга, so they land in the first file: about 2,330 on top of 22,428, or
roughly 10% more (estimate: 0.8 to 0.9 MB compressed).

## Steps
1. Branch `obroshyne` from `ux-fixes` (it now holds the performance and email work), in its
   own worktree.
2. Download script; save the data.
3. Address import: streets, buildings, report points. Tests: same-name streets, unchanged Lviv
   ids, outlines in and out of the boundary, the one-підчерга check.
4. Places and zones import.
5. Service area, texts, tests.
6. Marking the house. Tests: accepted and refused buildings, saving, old saved addresses, alerts
   sent again.
7. Compare with the current output: Lviv streets, houses, outlines and zones must be identical.
8. Run locally and check in the Browser pane: search both «Шевченка», save an address, mark its
   house with and without «Де я» (faked location), fly home, tap a
   building, send a report, add a place, zoom out. Compare the
   size and map timings with the numbers in the performance plan.
9. Update the docs and the handoff.

One session, no subagents: the steps depend on each other and the import code is already known.

## Going live (needs a separate OK)
- The import writes a small extra seed with only the village's rows. Loading it leaves the Lviv
  rows alone and stays well under the free 100,000 daily writes.
- A full re-import, now about 84,000 writes, will grow. Step 7 measures it; if it nears the
  limit, Lviv and the village are loaded on different days.
- Order: village seed first, then deploy the Worker and web app.
- To go back: roll back the Worker version. The extra rows do no harm if left.

## Result (built 2026-12-15)
- 59 streets, 1,135 houses (20 with a position from OpenStreetMap), 2,330 outlines, 1,111 report
  points, 6 places, 103 zone features. The boundary has two parts: a small one lies to the west.
- **Lviv is unchanged:** streets, houses, outlines, zones and places were compared with the
  previous output and are identical; the village's entries only follow them.
- Zones also use the boundary as a closing line, or houses at the edge would be in no block.
- The report points are named by `street_id` 0; `/api/houses` and `/api/address` refuse that id.
- Sizes, compressed: coloured buildings 0.80 -> 0.91 MB, zones 0.86 -> 0.89 MB, streets +1 KB.
  Map work per pass is the same (1,895 -> 1,901 places, 1-2 ms on a desktop).
- 98 Python and 642 TypeScript tests, type check and build pass.
- Checked in the Browser pane at 375 px on `wrangler dev`, with the two village seeds loaded on
  top of an existing database and LOE's real schedule: both «Шевченка», saving an address, marking
  (empty ground, a house, «Обрати інший», «Так», «Змінити будинок», a wrong підчерга, a grey
  house, «Скасувати»), «Де я» with a faked position, flying home, a building report, adding a
  place, zones. The saved-address report was sent to the local API directly (accepted).
- **Not checked:** a real phone; sending the marked point with alerts on against a real push
  subscription (the pane blocks notifications; covered by tests only).
- If re-sending the marked point fails, the alert stays on and every later sync tries again.

## Going live (done 2026-12-15)
Version `d34e15cb`. The seeds wrote 6,815 rows; the live database now has 1,316 streets, 27,805
house rows and 1,901 places. Live files match the build, a village address answers with 4.2, the
map colours the village, and the cron ran. No report or place was sent to the live site.
To go back: `npx wrangler rollback 60ea38c3-c402-4ff0-9165-29eecccadf36` in `apps/worker`; the
extra rows do no harm.

In `apps/worker`, seeds first, then the build and deploy as in [running.md](running.md):

    npx wrangler d1 execute svitlomap --remote --file=../../data/seed/villages.sql
    npx wrangler d1 execute svitlomap --remote --file=../../data/seed/village_places.sql

`data/` is not in git: run this from the folder that
holds the new `data/seed` and `data/out` (the worktree `.claude/worktrees/obroshyne`).
