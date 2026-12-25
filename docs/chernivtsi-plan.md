# Plan: Чернівці, the sixth city (BUILT LOCALLY 2026-12-23, hidden, not live)

User, 2026-12-23: «build Чернівці». Same rules as the other cities: exact data only, no colouring from neighbours,
hidden first (`live: false`), public only on the user's word.

**Approved 2026-12-23 («Build it»): steps 1 to 5. Step 6 approved the same day («Go live hidden»).**

**Done when:** `/chernivtsi?testcity=1` works like the other hidden cities, at most 25% of addressed buildings are grey,
and the other five cities' data and tests are unchanged.

## Result, 2026-12-23 (steps 1 to 5 done locally; nothing loaded, deployed or committed)
| | Measured |
|---|---|
| Addressed buildings | 20,295: one group 88.8%, several 1.5%, **grey 9.6%** (goal: at most 25%) |
| Coloured buildings | 18,344 of all 64,914 outlines in the box |
| Search | 1,600 streets, 32,470 houses, 18,497 with a position |
| Places | 527, 74.0% with a group |
| Map files (Brotli) | zones 397 KB, buildings 432 KB, streets 23 KB, places 17 KB, grey 859 KB |

**Wrong groups found: 0 of 300** random coloured buildings against the company's rows; 295 matched by script, 5 looked up by hand.
(An earlier 100 also had none, but that script was too loose for lanes, so it does not count.) OSM and the register lead to different groups for 9 buildings; those stay grey.

- **Code:** `scripts/import/cvoe/` (company pages -> `data/chernivtsi/list.json`), `scripts/import/chernivtsi/` (`names`, `register`, `outlines`,
  `aliases`, `parts`, `run`), `packages/shared/src/group-label.ts`, `apps/web/src/city-data/queue-words.ts`, `apps/worker/src/svitlobot/cities.ts`.
- **Commands:** [running.md](running.md), "Import Чернівці addresses".
- **Shared trigger:** `4-59/5` serves two cities; the scheduled minute decides (`svitlobotCityOf`), and a minute with no city throws.
- **«завулок» is a street type of its own**, found by that word (25 streets).
- **Checks:** 938 JS and 320 Python tests, type check, web build; the other cities' `data/out` and seeds are byte-identical, except that Lviv's
  `data/seed/places.sql` now also spares Чернівці. Both cities of the shared trigger stored their own hours in a local run.
- **App at 375 px, locally:** map coloured by today's hours, search with «завулок», result «Група 12», saving to «Мої місця», building card «Група 8»,
  place card, manual choice 1 to 12, «Про застосунок» with the register (CC BY), flights to Полтава and Львів, and `?testcity=0` hides the city.

### Found on the way, not changed
**An open building card can stop the flight to another city** (older than this work, seen Полтава -> Львів: the map stopped near Диканька).
When the city changes, the card's text changes size and `fitPopup` (`apps/web/src/features/map/popup-fit.ts`) moves the map, which ends the flight.
Fix: do not fit the card during a city flight, or close it when the city changes. Waits for the user's word.

## Going live, hidden (step 6: approved 2026-12-23, then PUT ON HOLD by the user the same day; both tasks are paused)
It could not run on 2026-12-23: 52,102 of that day's writes were used. Two app tasks do it (user: «Create both tasks»):
`chernivtsi-go-live-day-1` (2026-12-24 02:20: part 1, places, deploy, live checks) and `chernivtsi-load-day-2` (2026-12-25 02:20: part 2).
They run while the Claude app is open and the computer is awake; a late task runs at the next app start. If day 1 runs late, on 2026-12-25 after 02:00,
day 2 stops by itself and must be started by hand a day later.
**Until day 1 is done, do not change or rebuild `apps/web/dist`, `apps/worker/src` or `packages/shared/src`:** the task would then load but not deploy.
**Before day 1, compare the files with the tested ones** (project root): `sha256sum -c --quiet data/seed/chernivtsi-live/seeds.sha256` and the same with
`release.sha256` (the web build, the Worker's and the shared code). If the second fails, run all checks and build again before the deploy. Checked 2026-12-23: no Чернівці rows live, no id clash, deploy dry run fine.

The whole load is about 102,000 row writes (estimate: 2.9 a row, as measured on 2026-12-22), over the 100,000 a day, so it takes two days.
The day starts at 02:00 Kyiv. In `apps/worker`:

1. **Day 1, not before 02:00 on 2026-12-24** (about 60,000): note the database bookmark (`npx wrangler d1 time-travel info svitlomap`), then
   `npx wrangler d1 execute svitlomap --remote --file=../../data/seed/chernivtsi_part1.sql` and the same with `chernivtsi_places.sql`.
2. **Then the deploy,** after the rows: `npm run build -w @svitlomap/web`, `npx wrangler deploy`. It also moves Полтава to the shared trigger.
3. **Day 2** (about 42,000): `chernivtsi_part2.sql`, **once only**. Until then search does not know the 13,973 houses without a position.

`chernivtsi_addresses.sql` holds both parts at once: for a local database only. Both parts were loaded into the local one: 32,470 rows, other cities untouched.
Rollback: `npx wrangler rollback 9d1aa0a2-e123-4419-adff-30eedf5402bc`; the rows can stay.
Then check: hours of all six cities, the runs at :04 and :09, and CPU per run (pay at about 40 ms, [cron-cpu-plan.md](cron-cpu-plan.md)).

## Sources (checked 2026-12-23)
| What | Source | Finding |
|---|---|---|
| Hours | Svitlobot, folder `chernivtsi`, files `1.json` to `12.json` | Same as the company's page in all 12 groups for 23.12; last change 22.12 21:03 |
| Hours, original | <https://oblenergo.cv.ua/shutdowns/> | Plain HTML, half-hour cells, no bot check. Not needed now; a possible backup |
| Address -> group | <https://oblenergo.cv.ua/shutdowns-search/1/> (the number is the district; 6, 8, 11 hold near villages) | One page, one row per house: 26,737 rows for the city, 1,117 street names; 299 addresses are in several groups |
| House positions | City address register, data.gov.ua, CC BY, set `d8672081-88e6-4ef9-8f86-3f6634bac0f4` | 2020 CSV (cp1251): street, number, point, 27,610 rows. 2026-06-09 JSON: point and today's street name, no number |
| Buildings, places, roads | OSM and Overture, as elsewhere | 64,914 outlines in the box; about 4,300 have an OSM address |

- The site has no `robots.txt` (the address returns the start page).
- «Чернівці is not on Svitlobot» in [two-cities-plan.md](two-cities-plan.md) was wrong and is corrected there.
- **The two register files join by position:** 27,143 of 27,608 points of 2020 have a 2026 point within 0.5 m. This gives each
  house its number and today's street name, and an exact list of renamed streets («28 Червня» -> «Конституційна»).
- «МЗ» (maybe on) on the company's page is «off» at Svitlobot. We keep that.

## Coverage, measured with our matcher (scratch run before the build; final numbers above)
| | Addressed buildings | One group | Several | Grey | Coloured buildings |
|---|---|---|---|---|---|
| OSM addresses only | 4,327 | 81.3% | 2.8% | 15.9% | 3,640 |
| **With the city register** | 20,557 | 78.2% | 1.5% | 20.3% | **16,377** |

- Many of the grey ones are lanes the trial script did not read («1 провул.Шипинський» = «ШИПИНСЬКИЙ ПРОВ. 1-Й») and names
  written two ways («Александрі В.» / «Александрі Васіле»), so the final share should be lower. Not measured.
- Only register points inside a building outline were used (20,153 of 27,608).
- Where OSM and the register both name a building, 3,162 agree and 355 differ, mostly by a letter or an old street name.

## Different from the other cities
1. **Groups are 1 to 12, not 1.1 to 6.2.** Inside the app group 1 is stored as `1.1`, 2 as `1.2`, ... 12 as `6.2`, so the
   database, alerts and map need no change. People see «Група 8» in Чернівці and «Підчерга 4.2» elsewhere.
2. **All 5 cron triggers are used.** Полтава's trigger becomes `4-59/5`: it runs Полтава at :09, :19, ... as today and
   Чернівці at :04, :14, ... Each run still handles one city and has its own CPU limit.
3. **The flight picture must be made again:** it ends at 48.2 N, and Чернівці starts at about 48.24 N.

## Rules for exact data
- A house gets a group only if the company's list names that house on that street in that settlement.
- A register point counts only inside an outline. If OSM and the register lead to different groups, the building stays grey.
- Streets joined by hand go into an aliases file with the reason; a name that could be two streets colours nothing.
- Check (done with 300): 60 random coloured buildings against the company's page, 0 wrong allowed.

## Steps
1. **Addresses:** `scripts/import/cvoe/` (reads the company's page), `scripts/import/chernivtsi/` (register join, names, aliases,
   run), box about 48.235-48.400 N, 25.80-26.05 E, the city and the villages in it; street ids from 700,000,001. Coverage report.
2. **Hours:** Svitlobot reader takes a city's own file names; trigger shared as above; tests.
3. **Places and zones:** existing scripts, one entry in `common/cities.py`.
4. **App:** `cities.ts`, sources and «Про застосунок» texts (with the city register named), «Група N» wording, flight picture.
5. **Check:** all tests, type check, build, the app at 375 px, other cities' files byte-identical.
6. **Going live, hidden:** load the rows, then deploy. **Asks for a separate yes.** Two days, see above.

Work split: step 1 is the difficult one (Opus, medium); steps 2 to 4 are routine (Sonnet, medium). Steps 1 and 2 touch
different files and can run at the same time.

## Not checked yet
- Whether Cloudflare in front of the company's site also lets a Worker read it (only matters for a backup).
- CPU time with a sixth city, a real phone, pushes.
