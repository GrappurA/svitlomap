# Івано-Франківськ, Хмельницький, Полтава (night of 2026-12-22)

User, 2026-12-22: build Івано-Франківськ alone overnight, same rules and same UI/UX as Lviv and Вінниця, at
least 75% coverage, each feature in its own session, then another big city with easy data.

## Decided (user, 2026-12-22)
- **Going live: hidden only.** Migrations, both cities' seeds and deploys to the live site are approved, with
  `live: false`. Showing a city to users waits for the user. No push to GitHub.
- **Coverage:** at least 75% of buildings that have an address get a підчерга (the measure used for Lviv and
  Вінниця). No guessing from neighbours or the nearest street to reach it.
- **Second city:** Хмельницький.
- **Credit in «Про застосунок»:** minimal, the same as Вінниця's live text («Графіки: Світлобот.» plus the power
  company). The user was told that Svitlobot's CC BY 4.0 asks for a link and licence, and chose this.
- Any website may be used. Bot checks and `robots.txt` bans are still not worked around.
- Plans are written here and built without waiting for approval.

## Sources (checked 2026-12-22)
| | Івано-Франківськ | Хмельницький |
|---|---|---|
| City id / Svitlobot folder | `ivano-frankivsk` / `ivano_frankivsk` | `khmelnytskyi` / `khmelnytskyi` |
| Hours | live, 22 Dec has outages | live, 22 Dec has outages |
| Address list | 12 PDFs, one per підчерга, winter 2026-27, linked under «Графіки погодинних вимкнень» on <https://oe.if.ua/uk/sections/5e9f1c5fdb9c42704449b999> (needs `curl --compressed`) | one PDF, 78 pages, households, 2026-10-09, `hoe.com.ua/Content/Uploads/GPV6/pdf/` |
| Columns | черга, підчерга, район, населений пункт, вулиця, будинки | населений пункт, вулиця, будинки, підчерга |
| Rough box | 48.87-48.97 N, 24.64-24.79 E | 49.36-49.48 N, 26.87-27.10 E |
| OSM outlines in the box | 32,755, of them 6,440 with an address (20%) | 28,440, of them 16,657 with an address (59%) |

Known traps: in the Івано-Франківськ PDFs a long settlement name overprints the street column, so text must be read
by column, not by line. «Івано-Франківський» is also a district, so rows are picked by settlement. A non-household
list exists for Хмельницький but seems to give only whole черги: not to be mixed in without a check.

## Third city: Полтава (chosen 2026-12-22, user: «look for one more city»)
- **Hours:** Svitlobot folder `poltava`, live, half-hour cells. City id `poltava`. Rough box 49.53-49.65 N, 34.45-34.65 E.
- **Address list:** «Графік погодинного відключення» for 2026-10-01 to 2027-04-01, reissued 9 December 2026, 140 pages:
  <https://www.poe.pl.ua/wp-content/uploads/2026/12/HPV_26_27-hruden-onovlenyj-.sajt.pdf>. Free text («вул. Довга, … 10, 12-16»), many
  streets named with no houses, so it is the hardest of the three to read. OSM counts not taken yet (Overpass overloaded).
- **Not chosen:** Чернігів (the cleanest table with houses, but headed «з 25.12.2025», and no proof that it is still in force);
  Черкаси (current, but mostly street names); Рівне (free text). Чернівці is on Svitlobot (checked 2026-12-23, [chernivtsi-plan.md](chernivtsi-plan.md)). No list found by search for
  Житомир, Тернопіль, Луцьк; their power companies' sites were not opened.

## Sessions
User, 2026-12-22: more, smaller sessions; Sonnet by default, Opus only for difficult pieces.
1. Together: hours for several cities (Sonnet); list readers: Івано-Франківськ with its OSM files (Sonnet), Хмельницький
   (Sonnet), Полтава (Opus, free text).
2. Івано-Франківськ matching, seed, coverage (Opus); the matching code is written to be reused.
3. Хмельницький and Полтава matching (model by how hard the lists prove to be).
4. Per city: places and zones (Sonnet); then the app and the parity check against Lviv (Sonnet).

The main session checks each result, applies migrations, loads seeds and deploys. A city below 75% is
still built hidden, with the shortfall written here.

Rules for every session: work on `ux-fixes` in the main folder (imports need the gitignored `data/`), touch only
your files, commit only your paths, never deploy, never write to the remote database, never push.

## Live database and deploys
- **2026-12-22 01:48 Kyiv:** migration `0007` applied `--remote`; `ivano-frankivsk_addresses.sql` loaded (25,821 rows,
  75,249 writes). Lviv (27,805) and Вінниця (10,806) house rows unchanged. No deploy yet. **Do not load it again
  unless it changes.** Database before it: bookmark `00000571-00000000-00005148-cf3f596352055a8fee382671ee4e6200`.
- **2026-12-22 02:07 Kyiv:** `ivano-frankivsk_places.sql` loaded, 707 places; Lviv's and Вінниця's 2,641 unchanged.
- **2026-12-22 02:27 Kyiv: Івано-Франківськ LIVE, HIDDEN**, Worker version `74326495-d951-4b8c-a9fb-d182f380a6e5`, commit `322746f`.
  Rollback: `npx wrangler rollback e3f4fcd8-e1ba-4a65-b503-682c57b1660f` in `apps/worker` (the loaded rows and `0007` can stay).
  Live checks: page, `sw.js`, main JS, CSS and three data manifests match the build; schedules 200; missing file 404; without the
  switch the picker shows only Львів and Вінниця and `/ivano-frankivsk` opens Львів; with `?testcity=1` the city and its zones
  show. See it: <https://svitlomap.online/ivano-frankivsk?testcity=1> (off again: `?testcity=0`).
- Lviv's `data/seed/places.sql` was made again in `23289cc`; it now spares every listed city. Older copies would delete their places.
- **2026-12-22 03:53 Kyiv:** loaded Полтава in full (612 streets, 8,405 houses, 470 places) and Хмельницький part 1 (1,304 streets, the
  13,592 houses with coordinates, 458 places); 70,691 writes. The other cities' rows are unchanged. Database before it: bookmark
  `00000596-00000000-00005149-ebbb91bb958c78cdc069855ebf6cee44`.
- **2026-12-22 04:19 Kyiv: Хмельницький and Полтава LIVE, HIDDEN**, Worker version `3c3247b0-8979-4bb6-940d-127f5a23a6d0`, code of `7794a36`.
  Rollback: `npx wrangler rollback 74326495-d951-4b8c-a9fb-d182f380a6e5` in `apps/worker` (the loaded rows can stay).
  Before it: 916 JS and 258 Python tests, type check and web build pass. Live checks: page, `sw.js`, main JS, CSS and five data manifests
  match the build; missing file 404; without the switch the picker lists only Львів and Вінниця and `/khmelnytskyi` opens Львів; with
  `?testcity=1` all three new cities draw. First hours runs 04:37 (Хмельницький) and 04:39 (Полтава) OK, hours stored, no errors.
  **CPU per run, 04:20-04:42, ten runs of all five jobs: 14-31 ms, all ended ok** (Lviv 16, 21, 31). Over the written 10 ms limit, as before tonight
  (4-24 ms), and Lviv's 31 is a new high; [cron-cpu-plan.md](cron-cpu-plan.md) says pay at about 40 ms or on `exceededCpu`.
- **2026-12-22 10:31 Kyiv: Івано-Франківськ PUBLIC** on the user's word, version `fd6e2460-6d94-4b71-bc51-bc04154b5a7d`; villages and places loaded just before.
  Details and rollback: the top of [session-handoff.md](session-handoff.md).
- **Checking in the Browser pane:** show the pane first. Hidden, it draws 2-3 frames a second and the map looks blank, in every city.
  It also refuses service workers on any site, so offline use and pushes need a real phone or browser.
- **2026-12-23 02:20 Kyiv: the rest of Хмельницький LOADED** with `khmelnytskyi_update.sql`, **do not load it again**: houses 13,592 -> 30,958,
  streets 1,304 -> 1,302, 52,102 writes; the other cities' counts are unchanged. No deploy. It replaces `khmelnytskyi_part2.sql`: **never run
  that one.** Database before it: bookmark `0000080a-00000004-0000514a-3a612c7c92b14f477354a6cc5bea2d59`.
  Details: [khmelnytskyi-more-data-plan.md](khmelnytskyi-more-data-plan.md).
- **Matcher fix, 2026-12-22:** `citylist/streets.py` merged nested street names even when they are two streets («Верхня» and
  «Верхня Берегова»; «Богдана Хмельницького» with an address typed into OSM's street field). 13 buildings changed in Хмельницький, 5 in
  Полтава, none in Івано-Франківськ. Both cities' outputs and seeds were rebuilt after it.
- The free plan allows 100,000 row writes a day, reset at 02:00 Kyiv; past it Lviv's schedule could not be saved either.
  One house row costs about 3 writes, so Хмельницький and Полтава must be counted before loading.

## Results
(filled in as sessions finish)

### Session 1: hours for several cities (built 2026-12-22, not deployed)
- The Вінниця job is now `apps/worker/src/svitlobot/`, one run per entry of `cities.ts` (id, folder, name in the
  alarm email, cron). Вінниця's id, cron, stored state and email text are unchanged.
- Івано-Франківськ is in `packages/shared/src/cities.ts` with `live: false` and the provisional box, cron
  `2-59/10 * * * *`. Three of the free plan's 5 triggers are used; Хмельницький would be the fourth (`7-59/10` is free).
- **A new Svitlobot city:** `svitlobot/cities.ts`, shared `cities.ts`, the cron in `wrangler.toml`, texts in
  `city-texts.ts` and `about-cities.ts` (one `svitlobot("<company>")` line), `OTHER_CITIES` in `build-data.mjs`.
- Defaults chosen: texts say area «Івано-Франківська», addresses «Прикарпаттяобленерго»; «Про застосунок» has no link
  and assumes buildings and places come from OpenStreetMap and Overture, as for Вінниця (**check after the import**).
  A city set is built only when all four import files are present. `/<city>` links now accept a hyphen.
  The unused `fetch-text.ts` is deleted.
- Migration `0007_drop_houses_position.sql`, applied locally only; live: `npx wrangler d1 migrations apply svitlomap
  --remote` in `apps/worker`. No query used the index.
- Checked: 903 JS tests, type check, web build (without Івано-Франківськ data), local `wrangler dev` runs of both
  Svitlobot crons with real hours for 2026-12-22 (no local push subscriptions, so no pushes were exercised live).
  Not checked: the app's screens in a browser (no city data yet), CPU time on Cloudflare.

### Session 2: Івано-Франківськ addresses (built 2026-12-22, local database only)
- **Coverage, 6,550 addressed buildings:** one підчерга 5,668 (86.5%), several 227 (3.5%), grey 655 (10.0%).
  City alone 6,018: grey 9.0%. Target (grey at most 25%) met. Without OSM address points: 9.9% grey of 6,434.
  Villages over 25% grey: Хриплин 75% (18 of 24), Угорники 40% (12 of 30), Микитинці 27% (24 of 88), Загвіздя
  36% (4 of 11): the lists do not name those houses.
- **Box** 48.855-48.975 N, 24.635-24.795 E; suggested centre 48.9225 N, 24.7103 E (OSM city node).
- **Seed:** 1,107 streets, 24,714 house rows (5,852 with coordinates), loaded into the local D1 only.
- **Sources:** OSM only for buildings (no usable address register, see data-sources.md), so places and zones
  need nothing extra.
- Defaults chosen: rows without house numbers colour nothing; a corpus «18 к1» is the lists' «18/1» (plain «18»
  only when no «18/…» is listed); garages, premises and plots colour nothing; a renamed street takes its old
  name's list too, unless another road still has that name; villages in the box are included.
- Checked: Python tests, 50 random buildings and every row of the box's settlements against a second PDF
  extraction, Lviv's and Вінниця's `data/out` and `data/seed` files unchanged. Not checked: the data in the app.

### Session 3: Івано-Франківськ places and zones (built 2026-12-22, local database only)
| | Львів | Вінниця | Івано-Франківськ |
|---|---|---|---|
| Places (with a підчерга) | 1,901 (64%) | 740 (38%) | 707 (64%) |
| Zone areas / borders | 1,368 / 4,139 | 689 / 1,557 | 640 / 1,548 |
| Zone ground, km² | 44.4 | 20.5 | 13.5 |
| Coloured buildings inside a zone | 96.7% | 93.4% | 97.6% |
| Grey buildings inside a zone | 24.9% | 28.7% | 16.3% |
| Zone ground over 60 m from any coloured building | 0.8% | 3.2% | 0.7% |

- Cities beside Lviv are now one entry in `scripts/import/common/cities.py`; places, zones and the Overture
  fetch read it. Box and centre are set in `packages/shared/src/cities.ts`.
- Defaults chosen: zones ignore driveways (`service`) in the road download; for cities added from now on an
  empty sliver is filled only within 100 m of a coloured building (strips had crept along the railway).
  Вінниця and Lviv keep their old rule.
- Checked: Python and JS tests, type check, web build with the city's set, a drawn map, Lviv's and Вінниця's
  outputs and seeds byte-identical after a re-run (but for that one line of `places.sql`, then restored).
  Not checked: the app's screens in a browser; the city-switch flight picture was not remade.

### Session 4: Івано-Франківськ in the app and parity (checked 2026-12-22, local, `?testcity=1`, 375 px)
| Area | Result | Note |
|---|---|---|
| Map zones, green / red / mixed / grey buildings | same | seen with a temporary local outage; zone borders as elsewhere |
| Map credits | same | |
| Map point by holding | same code | not tried |
| Address search, several підчерги, villages | same | villages show in brackets and have house numbers |
| «Мої місця», city on card | same | |
| Підчерга by hand, marking a house | same | a house of another підчерга is refused |
| Hours today / tomorrow, half hours, «Оновлено», source | same | tomorrow seen with a made-up local row |
| Offline copy, red banner, grey after 3 days | same code | unit tests only |
| Pushes, return alerts, timers | same code | unit tests only; the pane blocks notifications |
| Reports | same | sent from a saved line, marked on a nearby place; the majority override was not tried |
| «Де зарядитись», «Додати місце» | same | sockets, generators and closed places not tried |
| City chip, picker, `/ivano-frankivsk`, switching | same | |
| «Про застосунок» | differs (user's wording) | plain «Графіки: Світлобот.», no link, no grey-buildings line |
| Grey buildings | better | 10.0% of addressed buildings (Вінниця 54.1%, Lviv 21.5%) |
| Page title, share preview, app description | differs | name only the live cities; change at launch |
| Install guide, review form, support button | same | no city in them |

- **Without the switch** (`?testcity=0`, storage cleared): the link opens Lviv; the start question, chip and picker have
  no Івано-Франківськ; a phone there is told it is outside the cities. `/vinnytsia` and Lviv open as before.
- **Box and centre** in `cities.ts` match the import. «Про застосунок»'s sources are right: buildings from OSM, places
  from OSM and Overture.
- **Flight picture** remade once for all five cities: 22.9-35.7 E, 48.2-50.5 N at zoom 7.75 (3919 x 1081 px, under the
  4096 px texture limit), 256 KB (was 153 KB). A little softer than before. Checked as an image; no mid-flight frame was
  captured (the flight ended before the screenshot), so **look at a Lviv-Вінниця flight on a phone**.
- **Size, Brotli, Івано-Франківськ / Вінниця:** zones 164 / 238 KB, places 21 / 24, coloured buildings 148 / 273,
  streets 17 / 6, grey 558 / 1000. In line: every file but streets is smaller.
- **First visit** (slow link 1.6 Mbit/s, 4x slower processor, 3 runs): zones at 12.9-13.1 s (Вінниця 14.2-14.4 s),
  all files saved at 24 s (32 s).
- Not checked: a real phone, the live Worker.

### Полтава addresses (built 2026-12-22, local database only): target not met
| Layer, buildings with one підчерга | All 6,659 addressed | City 5,153 |
|---|---|---|
| Named houses only | 25.3% | 31.2% |
| **+ whole streets, no contradiction (shipped)** | **59.3%** (3,946) | **64.0%** (3,300) |
| + whole streets with houses elsewhere or in doubt (only measured) | 62.9% | 68.3% |

- Shipped: 66 more buildings in several підчерги (1.0%), grey 39.8% (city 34.7%). **75% is not reachable honestly:** even
  the unsound third layer stays under it.
- **Why grey:** 1,489 buildings on streets the list does not have for that settlement (714 of them in Розсошенці; in the city
  Суконний, Новозіньківська, Прямокутний and others are nowhere in the city rows), 1,158 on streets where it names other houses
  or contradicts itself (Покровська, Матвійчука, Шевченка).
- **Likely error:** 60 random coloured buildings against the PDF text: 0 wrong. 60 random ones in the city against the company's
  form: 0 differ (34 by whole street, 26 named). With the first sample, 2 of 75 whole-street answers differed: expect 0-5%.
- **Box** 49.525-49.685 N, 34.42-34.67 E (the city and 17 villages in full); centre 49.5897 N, 34.5508 E (OSM city node).
- **Seed:** 611 streets, 8,403 house rows (3,891 with coordinates), ids 600,052,888-699,977,708; about 25,000 writes to load.
- Defaults: ranges give their two ends; an entry that could be two streets or settlements colours nothing, and stops the
  whole-street rule on a street it may contradict; Дублянщина is part of the city; a village listed by name alone is whole.
- Limit: 641 listed names have no address in OSM; those listed without houses cannot be found in the app's search.
- Checked: 252 Python tests; `data/out` and `data/seed` of Львів, Вінниця and Івано-Франківськ byte-identical. Not checked:
  the data in the app, places and zones, villages against the form.
- **For the owner:** show the city with a third of addresses grey, or first ask Полтаваобленерго for the full list (or for
  leave to use its address form).

### Хмельницький addresses (built 2026-12-22, local database only)
- **Coverage, 16,610 addressed buildings:** one підчерга 12,610 (75.9%), several 713 (4.3%), grey 3,287 (19.8%).
  City alone 16,331: grey 19.3%. Target (grey at most 25%) met. Villages over 25% grey: Шаровечка 71% (53 of 75),
  Лісові Гринівці 91% (49 of 54). Ружичанка, Давидківці, Шумівці and Мацьківці have no addressed building.
- **Box** 49.355-49.475 N, 26.885-27.105 E; suggested centre 49.4196 N, 26.9794 E (OSM city node).
- **Seed:** 1,301 streets (ids 500111199-599990438), 30,843 house rows (13,596 with coordinates), local D1 only.
- **Grey:** 1,077 buildings on streets not in the list or not matched, 2,210 with a number the street does not list.
- **Non-household list not used:** all 6,053 houses it names are in the household list; its підчерги are the same
  for 96.7% and never include one the household list lacks.
- Defaults chosen: every village the box touches is included; «корп.1» is house «3/1»; entrances and «буд.» are
  the house itself; «Польова» takes both the list's «Польова» and «Польова (Гречани)»; «Цегляна»/«Цегельна» and
  «Рибачий»/«Рибацький» are taken as one street.
- Limit of the shared matcher: it treats «вулиця Верхня» and «Верхня Берегова», and «Кам’янецький» and
  «2-й Кам’янецький провулок», as spellings of one street, so their lists are merged.
- Checked: 256 Python tests; 50 random coloured buildings against the PDF's plain text (50 agree); `data/out` and
  `data/seed` of Львів, Вінниця and Івано-Франківськ byte-identical. Not checked: the data in the app, places and
  zones, the matched streets on the ground.

### Хмельницький and Полтава in the code (built 2026-12-22, not deployed)
- Both `live: false`, with their texts, About lines (Полтава adds «Близько 40% будинків з адресою поки сірі…»; its measured
  share is 39.8%) and city sets in `build-data.mjs`. The flight picture covers both boxes (a test checks 0.25° around each).
- **Crons, all 5 of the free plan's triggers:** :00 Lviv, :02 Івано-Франківськ, :05 Вінниця, :07 Хмельницький, :09 Полтава.
  A sixth city must share a run. The limit is per account, so another Worker's trigger would make the deploy fail.
- **One run against the free limits**, read from the code:
  - Outgoing requests (limit 50): Lviv 2; a Svitlobot city 12, at most 23 when only some files changed; the owner's email 1.
    Pushes leave from queue runs, 5 at a time.
  - D1 queries (limit 50, a batch counts as one): about 20 for a Svitlobot run and 25 for Lviv's, with all five cities
    and pushes to send. With no alerts stored the push part is 2.
  - D1 rows read: about 10 for the schedules, plus every alert and every `schedule_sent` row. About 100 a run today (6
    phones), so about 70,000 a day for 720 runs. **At the cap of 500 alerts** it could be about 5,500 a run, 4 million a day,
    close to the free 5 million. Estimate, not measured: at about 100 alerts look again (fewer runs that plan pushes).
- Checked: 916 JS tests, type check, web build, local `/__scheduled` runs of both new crons with real hours for 2026-12-22.
  Not checked: the parity of the two cities (later), CPU time on Cloudflare, live pushes.

### Хмельницький and Полтава: places and zones (built 2026-12-22, local database only)
| | Львів | Вінниця | Івано-Франківськ | Хмельницький | Полтава |
|---|---|---|---|---|---|
| Places | 1,901 | 740 | 707 | 458 | 470 |
| with підчерга | 64% | 38% | 64% | 70% | 39% |
| Zone areas / borders | 1,368 / 4,139 | 689 / 1,557 | 640 / 1,548 | 1,153 / 3,619 | 773 / 1,080 |
| Zone ground, km² | 44.4 | 20.5 | 13.5 | 27.8 | 12.0 |
| Coloured buildings inside a zone | 96.7% | 93.4% | 97.6% | 97.0% | 95.5% |
| Grey buildings inside a zone | 24.9% | 28.7% | 16.3% | 33.4% | 12.1% |
| Zone ground over 60 m from a coloured building | 0.8% | 3.2% | 0.7% | 0.5% | 2.9% |
| Length of streets without data inside a zone | 0.7% | 3.3% | 0.5% | 0.9% | 0.8% |

- **Полтава's grey streets** (named streets with no coloured building within 40 m, 607 of 1,246): 2.4 of their 317 km
  are inside a zone. Pictures of both cities (`data/<city>/check/city.png`, `centre.png`) show no colour spread over
  districts without data. Slivers: a roundabout island in Полтава and a road interchange in Хмельницький are filled.
- **Полтава shows five subqueues** (1.1, 1.2, 3.1, 3.2, 5.1): the company lists addresses under those alone.
- **Seeds:** `khmelnytskyi_places.sql` 458 rows, `poltava_places.sql` 470. Both loaded into local D1.
- **Lviv's `places.sql` regenerated:** only its DELETE line differs; it now spares all four other cities, so the
  warnings above about loading it are settled for these cities. Loaded locally: the other cities' places stayed.
- Checked: 258 Python tests; all other `data/out` and `data/seed` files byte-identical. Not checked: the app's
  screens, zones against the ground.

### Хмельницький and Полтава in the app: parity (checked 2026-12-22, local, `?testcity=1`, 375 px)

Read it with the Івано-Франківськ table above: the code is the same, so this covers what depends on the city.

| Area | Result | Note |
|---|---|---|
| `/khmelnytskyi`, `/poltava` links, status line | same | «Джерело: Світлобот», each city's own update time |
| Map colours against today's hours | same | red and green zones agree with the addresses tried; not compared zone by zone |
| Address search, street in several settlements | same, odd names | the village is in brackets. Names double the street type: «бульвар Шевченка бульвар», «провулок Шевченка пров.», «проїзд Проскурівського Підпілля проїзд», «вулиця сквер Шевченка» (from the address import) |
| House with several підчерги | same | worst state and the note (Шевченка 1 and Свободи 2 in Хмельницький, Європейська 104 in Полтава) |
| Address not in the list | same | names the city's power company, offers the manual picker (all 12, though Полтава's list uses five) |
| Saved places | same | places of different cities together, each with its city |
| «Де зарядитись», map point by right click | same | a touch press-and-hold was not tried |
| Closed places | same | hidden from the list at 04:00 (opening hours) |
| Sockets report | same | «розетки не працюють»: shown in the popup, the place left the list (Хмельницький) |
| Generators | not testable | no place in either city's data has the flag |
| Majority override | same | two devices «є світло» near Проскурівського Підпілля 89 turned it green over an outage |
| Grey building popup | same | |
| Switching between all five cities | same | the flight itself was not watched |
| «Про застосунок» | differs (by city) | Полтава has the «Близько 40% … сірі» line; Хмельницький has none |
| Alerts, pushes, timers | not tried | the pane blocks notifications |

- **Without the switch** (`?testcity=0`, storage cleared): `/khmelnytskyi`, `/poltava` and `/ivano-frankivsk` open
  Львів; the picker lists Львів and Вінниця only. `/vinnytsia`, its search, and Львів behave as before. Choosing a
  hidden city by position is covered by unit tests only.
- **Shared behaviour seen:** a location fix under 5 minutes old moves «Де зарядитись» to the city it is in, even on
  another city's link, with «Повернути …».
- **Size, Brotli KB:**

| | Львів | Вінниця | Івано-Франківськ | Хмельницький | Полтава |
|---|---|---|---|---|---|
| Zones | 458 | 238 | 164 | 356 | 162 |
| Places | 54 | 24 | 21 | 15 | 15 |
| Coloured buildings | 586 | 273 | 148 | 285 | 96 |
| Streets | 21 | 6 | 17 | 18 | 10 |
| Grey buildings | 852 | 1000 | 558 | 290 | 601 |

- **First visit** (slow link 1.6 Mbit/s, 4x slower processor), zones / all files saved: Львів 19 / 36 s (2 runs),
  Хмельницький 16 / 24 s, Полтава 12-13 / 24-25 s (3 runs each). Earlier: Вінниця 14 / 32 s, Івано-Франківськ
  13 / 24 s. No new city loads slower than Львів.
- **Test data removed** from the local database: three reports, and the two cities' edited schedules (the next cron
  run fetches them again).
