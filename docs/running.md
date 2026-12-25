# Running it locally

From the project root. Inputs live in `data/` (gitignored).

## Setup
    npm install
    python -m venv .venv
    ./.venv/Scripts/python -m pip install -r scripts/import/requirements.txt

## Checks
    npm test
    npm run typecheck
    ./.venv/Scripts/python -m unittest discover -s scripts/import -p "test_*.py" -t scripts/import

## Import data
Run in this order: places and zones take their subqueues from the buildings the address
import writes. All three need `data/villages/` (first command; needs a network and takes about a
minute; run it again only to refresh the village). Outputs: `data/seed/*.sql` and `data/out/` (`buildings.geojson`, `streets.json`,
`places.json`, `zones.geojson`).

    ./.venv/Scripts/python -I -X utf8 scripts/import/villages/fetch.py
    ./.venv/Scripts/python -I -X utf8 scripts/import/addresses/run.py    # --reparse re-reads the PDF
    ./.venv/Scripts/python -I -X utf8 scripts/import/places/run.py
    ./.venv/Scripts/python -I -X utf8 scripts/import/zones/run.py

Villages are listed in `scripts/import/common/villages.py` with their підчерга, which replaces the
PDF's. With each new PDF compare the two values the address import prints with LOE's live lookup.
`seed/villages.sql` and `seed/village_places.sql` hold the villages' rows alone, for a database
that already has Lviv; `addresses.sql` and `places.sql` hold everything.

The address import also reads `data/register.csv`, the city address register, if it is there.
Download it by hand in a browser (the portal shows scripts a bot check) from
<https://opendata.city-adm.lviv.ua/dataset/adreslviv> («register», «Завантажити»). Updated
weekly. If the portal renames its columns, the import stops and names the missing ones.
After an import, load the seeds into D1. The web build (`scripts/build-data.mjs`, about 40 s) turns
`data/out/` into the city set `apps/web/public/data/lviv/`: zones, places, buildings (with a
subqueue), streets and unlisted (grey) buildings, each under a content-hashed name with a
highest-level Brotli copy (`.br`), plus `manifest.json`. The Worker serves `/data/*` and sends the
`.br` copy to browsers that accept Brotli (HTTPS only; plain http on localhost gets gzip).
For `npm run dev` without a build, run `node scripts/build-data.mjs` in `apps/web`.

The zones step needs `data/roads.json`: roads and railways for Lviv from Overpass. POST this
query to `https://overpass-api.de/api/interpreter` (form field `data`) and save the response:

    [out:json][timeout:180];(way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|pedestrian|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link)$"](49.765,23.89,49.905,24.13);way["railway"="rail"](49.765,23.89,49.905,24.13););out geom;

`zones.geojson` holds blocks between those lines. A block takes the subqueue holding at least
60% of its matched building area, else it is left out. Polygons `{"z": subqueue}` are dissolved
areas; LineStrings `{"a", "b"}` are borders where the sides differ, with `a` on the right of the
line's direction and `b` on the left (absent when that side is uncoloured). Small or thin blocks
with no matched buildings take their neighbour's subqueue (`zones/absorb.py`). A mixed block of
5 ha or more is not left out: the ground within 30 m of each house takes that house's subqueue,
the nearer house winning (`zones/split.py`).

### Вінниця + Стрижавка
Inputs in `data/vinnytsia/` (gitignored): `voe-gpv.txt` (text of VOE's GPV PDF),
`osm-buildings.json`, `osm-roads.json`, `osm-places.json` and `osm-boundaries.json` (Overpass
`out geom` for relations 361818 Вінниця and 5257894 Стрижавка:
`[out:json][timeout:120];(relation(361818);relation(5257894););out geom;`, fetched from the
kumi.systems mirror when overpass-api.de gave 502). `register.xlsx` is not used (applicants' names).
Run the address import first; places and zones read its buildings. Outputs:
`data/out/vinnytsia/` (same four files as Lviv), `data/seed/vinnytsia_addresses.sql` (rows with
`city = 'vinnytsia'`, street ids from 300000001) and `data/seed/vinnytsia_places.sql` (deletes the
places in the Вінниця box first). The address import prints the coverage report (launch bar: at
most 25% of addressed buildings grey).

    ./.venv/Scripts/python -I -X utf8 scripts/import/vinnytsia/fetch_overture.py   # network, once
    ./.venv/Scripts/python -I -X utf8 scripts/import/vinnytsia/run.py
    ./.venv/Scripts/python -I -X utf8 scripts/import/vinnytsia/export_added.py <copy of the live seed>   # optional
    ./.venv/Scripts/python -I -X utf8 scripts/import/vinnytsia/export_control.py   # optional: 50 known houses
    ./.venv/Scripts/python -I -X utf8 scripts/import/places/run.py --city vinnytsia
    ./.venv/Scripts/python -I -X utf8 scripts/import/zones/run.py --city vinnytsia

`voe-answers.csv` (optional) holds VOE's answers for single houses ([vinnytsia-voe-answers-plan.md](vinnytsia-voe-answers-plan.md));
two підчерги are written `2.2;5.1`. `check_answers.py` makes it from the lookup script's files (three rounds, joined by `rounds.py`), keeping only answers whose street and house
VOE named the same ([vinnytsia-more-answers-plan.md](vinnytsia-more-answers-plan.md)); `export_update.py` then writes the update and its rollback. To add addresses to a loaded database, copy `vinnytsia_addresses.sql` before
re-running `run.py`, then `export_added.py` writes `data/seed/vinnytsia_added.sql` with only the new rows.

Parser: `scripts/import/voe/` (text -> rows; a subqueue label sits mid-cell, `voe/cells.py`).
Matching: `scripts/import/vinnytsia/` (street names by `street_match.py`, hand fixes in
`aliases.py`, Стрижавка by the nearest listed road within 40 m in `nearest_road.py`).

### Івано-Франківськ
Inputs in `data/ivano-frankivsk/` (gitignored): `pdf/1.1.pdf` … `6.2.pdf` (see data-sources.md), and Overpass
answers for the box `48.855,24.635,48.975,24.795`: `osm-buildings.json` (`way["building"](box);out geom tags;`,
fetched in 3x3 tiles and merged), `osm-roads.json` (highways and `railway=rail`, `out geom`), `osm-admin.json`
(`relation["boundary"="administrative"](box);relation["place"](box);`, `out geom`), `osm-boundaries.json`
(relation 2362670, `out geom`), `osm-addrnodes.json` (`node["addr:housenumber"](box);out;`). Outputs:
`data/out/ivano-frankivsk/buildings.geojson` and `streets.json`, and `data/seed/ivano-frankivsk_addresses.sql`
(rows with `city = 'ivano-frankivsk'`, street ids from 400000001). The first run reads the PDFs (about 3 min)
into `rows.json`; `--reparse` reads them again.

    ./.venv/Scripts/python -I -X utf8 scripts/import/ivano_frankivsk/run.py

Parser: `scripts/import/oeif/`. Matching: `scripts/import/citylist/` (city-neutral: settlements, street names,
house lists, seed); this city's settings and hand fixes: `scripts/import/ivano_frankivsk/`. Load locally, in
`apps/worker`: `npx wrangler d1 execute svitlomap --local --file=../../data/seed/ivano-frankivsk_addresses.sql`.

### Хмельницький
Inputs in `data/khmelnytskyi/` (gitignored): `hoe-households.pdf` (see data-sources.md) and the same Overpass
answers as for Івано-Франківськ, box `49.355,26.885,49.475,27.105`, boundary relation 1792913 (`q-tiles.sh` there
fetches them). First the list, then the matching:

    cd scripts/import; ../../.venv/Scripts/python.exe -m hoe.run; cd ../..
    ./.venv/Scripts/python -I -X utf8 scripts/import/khmelnytskyi/run.py

Outputs: `data/out/khmelnytskyi/buildings.geojson` and `streets.json`, and `data/seed/khmelnytskyi_addresses.sql`
(rows with `city = 'khmelnytskyi'`, street ids from 500000001). Load locally, in `apps/worker`:
`npx wrangler d1 execute svitlomap --local --file=../../data/seed/khmelnytskyi_addresses.sql`.

### Places and zones of any other city
Cities beside Lviv are entries in `scripts/import/common/cities.py` (box, projection centre, `fill_reach`).
Each needs `data/<id>/osm-places.json` and `osm-roads.json` (Overpass `out geom`; driveways are ignored) and
`data/out/<id>/buildings.geojson` from its address import.

    ./.venv/Scripts/python -I -X utf8 scripts/import/vinnytsia/fetch_overture.py --city <id>   # network, once
    ./.venv/Scripts/python -I -X utf8 scripts/import/places/run.py --city <id>
    ./.venv/Scripts/python -I -X utf8 scripts/import/zones/run.py --city <id>

Places go to `data/out/<id>/places.json` and `data/seed/<id>_places.sql`, zones to `data/out/<id>/zones.geojson`.
`places` has no city column, so Lviv's `places.sql` deletes everything outside the other cities' boxes.
**A `places.sql` written before a city was added would delete that city's places: run the Lviv places import
again before loading it.** Then, in `apps/worker`:
`npx wrangler d1 execute svitlomap --local --file=../../data/seed/<id>_places.sql`.

## Load the local database (in `apps/worker`)
    npx wrangler d1 execute svitlomap --local --file=schema.sql
    npx wrangler d1 execute svitlomap --local --file=../../data/seed/addresses.sql
    npx wrangler d1 execute svitlomap --local --file=../../data/seed/places.sql
    npx wrangler d1 execute svitlomap --local --file=../../data/seed/vinnytsia_addresses.sql
    npx wrangler d1 execute svitlomap --local --file=../../data/seed/vinnytsia_places.sql

Each city's seed deletes only its own rows (addresses by `city`; places by box, since `places` has
no city), so the files load in any order and one city can be re-imported alone.

## Push keys for return alerts (Phase 4)
Writes `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` into `apps/worker/.dev.vars`
(gitignored), which `wrangler dev` reads. Keys already there are never replaced; it prints names
only. The subject defaults to `mailto:nburov06@gmail.com`; on the live Worker set it with
`npx wrangler secret put VAPID_SUBJECT` (from `apps/worker`). Without all three, `/api/push-key`
answers `{"key": null}` and `POST /api/alerts` answers 503.

    npm run push-keys

The alert tables are in `schema.sql`. `alerts` holds one row per hashed device and line: the
building point, subqueues, push subscription and `confirmed_at` (the last time the app sent the
line). The cron deletes alerts not sent again for 30 days. `alert_sent` holds the last message per
line and subqueue, with no position. It is kept when an alert is turned off, and the cron deletes
rows after a day. To add them to a database that already
has imported data, run only their CREATE statements (from "Phase 4" to the end of `schema.sql`),
not the whole file: it drops and re-creates the imported tables.

## Database migrations (in `apps/worker`)
`schema.sql` always describes a fresh database. Changes to tables that already hold data go in
`apps/worker/migrations/` as numbered files; wrangler records which ones a database has had.
`0001_schedule_alerts.sql` (schedule alerts) rebuilds `alerts` so `lat`/`lon` may be NULL (a line
with no mapped building gets schedule pushes only), keeping its rows, and adds `schedule_sent`
(what each phone was sent from the schedule; the cron deletes rows after 2 days). It is safe on a
database created from the new `schema.sql`.

    npx wrangler d1 migrations apply svitlomap --local

At deploy, before `wrangler deploy` (the new Worker needs `schedule_sent`), the user runs it once
on the live database: `npx wrangler d1 migrations apply svitlomap --remote`. It writes about two
rows per stored alert.

`0004_city.sql` (feature 3): a `city` column (default `'lviv'`) on `streets`, `houses` and `alerts`;
`schedules` rebuilt with the key `(city, date)`, keeping its rows as Lviv's; new table
`city_fetch_state` (the Вінниця hours job). ADD COLUMN writes no rows. Apply `--remote` before the
deploy that carries feature 3 (the new Worker reads `city` everywhere), then load the two Вінниця seeds
`--remote`. Run the Вінниця job locally with `/__scheduled?cron=5-59/10+*+*+*+*`.

`0007_drop_houses_position.sql` drops the old house index (lookups use `houses_strip`). Run it `--remote`
with `d1 migrations apply`, before the next address import.

`0002_vinnytsia_compare.sql` adds only the table `vinnytsia_compare` of the Вінниця comparison job
([vinnytsia-compare-plan.md](vinnytsia-compare-plan.md)). Apply it `--remote` before the first deploy
that has the `*/15` trigger. Run the job locally with `/__scheduled?cron=*/15+*+*+*+*`, then read the
summary: `npm run vinnytsia-report` (add `-- --remote` for the live database).

The comparison itself runs on the user's PC (svitlo.live refuses Workers): one run is
`node scripts/vinnytsia-compare/run.ts` (stores into `data/vinnytsia/compare.sqlite`, log
`compare.log`); on a schedule it runs from GitHub Actions
(`.github/workflows/vinnytsia-compare.yml`, `run.ts --d1`, secrets `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID`, ends after `COMPARE_UNTIL`); the summary is `npm run vinnytsia-report -- --pc`
(local file) or `-- --remote` (live table).

## Run the Worker
The Worker serves the built web app, so build it first (and again after an import):

    npm run build -w @svitlomap/web
    npm run dev -w @svitlomap/worker

Fetch the schedule once: `/__scheduled?cron=*/10+*+*+*+*` (Lviv). The Svitlobot cities have their own
crons (`apps/worker/src/svitlobot/cities.ts`): Вінниця `5-59/10+*+*+*+*`, Івано-Франківськ
`2-59/10+*+*+*+*`, Хмельницький `7-59/10+*+*+*+*`, Чернівці and Полтава share
`4-59/5+*+*+*+*` (:x4 and :x9). That one needs its time, which `/__scheduled` ignores: use
`/cdn-cgi/handler/scheduled?cron=4-59/5+*+*+*+*&time=<ms of a minute ending in 4 or 9>`. A hidden city shows in the app with `?testcity=1`. Then
`/api/address?street=<id>&house=<n>` and `/api/houses?street=<id>` (house numbers for
suggestions). Street search and places come from the static `/data/streets.json` and
`/data/places.json`. Every `/api/*` call counts toward a cap of 600 a minute per IP (429 after);
public GET answers are kept in the edge cache, keyed by the route's own parameters.

## Read feedback
Messages from the form in «Про застосунок», newest first; kept 90 days. Uses the local database
unless `--remote` is given. To add the table to a database that already has imported data, run
only its CREATE statements (from "Phase 5" in `schema.sql`).

    npm run feedback -- list [count] [--remote]
    npm run feedback -- delete <id> [--remote]

PowerShell may drop the `--`; there, run `node scripts/admin/feedback.ts list --remote` instead.

Each review is also emailed to the owner once two things are set: the address is verified in
Cloudflare, and it is saved with `npx wrangler secret put FEEDBACK_TO` (in `apps/worker`).
Without them reviews are only stored. See [feedback-email-plan.md](feedback-email-plan.md).

## Import Полтава addresses
From the project root; the list is `data/poltava/list.pdf` (see [data-sources.md](data-sources.md)). Only the second needs the network.

    ./.venv/Scripts/python -I -X utf8 scripts/import/poe/run.py            # PDF -> list.json
    ./.venv/Scripts/python -I -X utf8 scripts/import/poltava/fetch_osm.py  # keeps files already there
    ./.venv/Scripts/python -I -X utf8 scripts/import/poltava/run.py        # outputs, seed, coverage; about 80 s

Checks: `poltava/pdf_check.py` (random buildings beside the PDF text), `poltava/form_check.py` (against the company's
form, 7 minutes or more). Load locally from `apps/worker`: `npx wrangler d1 execute svitlomap --local --file=../../data/seed/poltava_addresses.sql`.

## Import Чернівці addresses
From the project root; sources in [chernivtsi-plan.md](chernivtsi-plan.md). Only `--fetch` needs the network.

    ./.venv/Scripts/python -I -X utf8 scripts/import/cvoe/run.py --fetch   # company pages -> list.json
    ./.venv/Scripts/python -I -X utf8 scripts/import/chernivtsi/run.py     # outputs, seeds, coverage

Load locally with `chernivtsi_addresses.sql`; the live database takes `_part1` and `_part2` on two days.

## Push queue
`wrangler dev` simulates the queue by itself. On a new Cloudflare account create it once, before the
first deploy: `npx wrangler queues create svitlomap-pushes`.

## Deploy (Cloudflare)
Live at <https://svitlomap.online> (custom domain; `workers.dev` is off, see
[custom-domain-plan.md](custom-domain-plan.md)). Never deploy with unfinished work in the tree.
Build first, then publish from `apps/worker`:

    npm run build -w @svitlomap/web
    npx wrangler deploy

To re-import data, run the two seed files with `d1 execute svitlomap --remote --file=...`. One
load wrote about 84,000 of the 100,000 free daily rows before Оброшине; with it an estimated
91,000. The village alone: 6,815 (see [obroshyne-plan.md](obroshyne-plan.md)). Never run all of `schema.sql` remotely
without the seeds after it: it drops the imported tables. Push keys are Worker secrets.

## Delete an added place
Lists or deletes user places and their reports, without asking for confirmation. Uses the local
database unless `--remote` is given.

    npm run places -- list [count] [--remote]
    npm run places -- delete <id> [--remote]
