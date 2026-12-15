# Data sources (Phase 0 findings, 2026-12-13)

## LOE schedule
- `https://api.loe.lviv.ua/api/menu_items/238` is today (about 3 KB), `.../256` is tomorrow.
- Text is in `rawHtml`, one line per subqueue: `Група 1.2. Електроенергії немає з 14:30 до 17:30.`
- Do not use `menus?type=photo-grafic`: 4 MB, includes the whole archive.
- The item ids are observed, not documented. Handle them changing.
- Answers scripts from a home connection and from a Cloudflare Worker (2026-12-13): schedule
  200 with all 12 subqueues, street list 200. 3 ms CPU for both fetches and the parse.

## LOE addresses (`https://power-api.loe.lviv.ua/api`)
- `pw_streets?city.id=693&pagination=false`: 1,659 streets.
- `pw_accounts?pagination=false&city.id=693&street.id=<id>`: `buildingName`, `chergGpv` (subqueue).
- **Blocked for bulk use:** after a few dozen street requests the server returns 429 with a
  Cloudflare bot challenge (`Cf-Mitigated: challenge`). Do not try to get around it.
  The full address import needs LOE's permission or another route.

## LOE published address list (PDF), the preferred route
- Official GPV list for 2026-10-01 to 2027-04-01, 986 pages, on `api.loe.lviv.ua/media/`:
  <https://api.loe.lviv.ua/media/6a7c6364f3c07_%D0%93%D1%80%D0%B0%D1%84%D1%96%D0%BA%20%D0%BF%D0%BE%D0%B3%D0%BE%D0%B4%D0%B8%D0%BD%D0%BD%D0%BE%D0%B3%D0%BE%20%D0%B2%D1%96%D0%B4%D0%BA%D0%BB%D1%8E%D1%87%D0%B5%D0%BD%D0%BD%D1%8F%20%D0%B5%D0%BB%D0%B5%D0%BA%D1%82%D1%80%D0%BE%D0%B5%D0%BD%D0%B5%D1%80%D0%B3%D1%96%D1%97%20(%D0%93%D0%9F%D0%92)%20%D0%9F%D1%80%D0%90%D0%A2%20%C2%AB%D0%9B%D1%8C%D0%B2%D1%96%D0%B2%D0%BE%D0%B1%D0%BB%D0%B5%D0%BD%D0%B5%D1%80%D0%B3%D0%BE%C2%BB%20%D0%BD%D0%B0%20%D0%BF%D0%B5%D1%80%D1%96%D0%BE%D0%B4%20%D0%B7%2001%20%D0%B6%D0%BE%D0%B2%D1%82%D0%BD%D1%8F%202026%20%D1%80%D0%BE%D0%BA%D1%83%20%D0%B4%D0%BE%2001%20%D0%BA%D0%B2%D1%96%D1%82%D0%BD%D1%8F%202027%20%D1%80%D0%BE%D0%BA%D1%83.pdf>
- Local copy: `data/gpv.pdf` (gitignored).
- Columns: subqueue + number, row number, settlement, street, house numbers. Subqueue cells are
  merged. About 5,300 rows start with "Львів".
- **Full parse done** (pdfplumber 0.11.8, `spikes/gpv-pdf/`): 42,689 rows, all 12 subqueues.
  For Lviv: 1,257 streets, 25,306 addresses.
- Of 30,179 addressed OSM buildings: 67.7% one subqueue, 2.1% mixed, 30.2% no match
  (10.3% street not found, 19.9% house number not on the street). That colours about a third of
  all outlines.
- Agreement with the saved live lookups: 95.3% of 2,087 records. All differences are on 3 of the
  sampled streets, nearly all on two: Брюховицька (PDF 2.1, live 1.1) and Беринди П. (PDF 4.1,
  live 2.1). Cause unknown; the PDF may be older than the live database.
- Matching ignores the street type, so e.g. Шевченка Т. street and avenue merge (3 such names).
- Reissued each half-year, so the import must be repeatable.

## Existing similar project
[svitlolviv.org](https://svitlolviv.org) ([code](https://github.com/Elon-TuskOFF/svitlolviv)): an
unofficial live map of Lviv buildings with and without power, plus Drohobych, Kyiv and
Ivano-Frankivsk. Its README says it crawls LOE's address table. Seen live 2026-12-13. No licence
shown for the code. SvitloMap differs by charging places, user reports and alerts.

## Terms
No terms of use found (web search and poweron.loe.lviv.ua page text). `poweron.loe.lviv.ua` and
`loe.lviv.ua` robots.txt disallow nothing. Absence of terms is not permission.

## Other LOE data
poweron.loe.lviv.ua has a search of outages in the network right now, by community, town and street.
- Endpoint, read from a browser 2026-12-15: `power-api.loe.lviv.ua/api/pw_accidents?page=1&otg.id=
  &city.id=693&street.id=` (a blank id means any). Street, house numbers, start, expected return and
  reason. Lviv had 10 records, the Оброшинська community (`otg.id=31`) 2, Оброшине (`city.id=781`) 0.
- The three Lviv records read and both community ones were repairs. Not checked: breakdowns,
  access from a Worker, request limits.
- These outages are not in the hourly schedule, so the app does not know about them today.

## Sources for Оброшине (checked 2026-12-15)
- **LOE's PDF and live lookup disagree:** 4.1 against 4.2; 4.2 is right, see
  [obroshyne-plan.md](obroshyne-plan.md). Lviv has streets like this too (Брюховицька, Беринди П.).
- bezsvitla.com.ua and elc.pp.ua have village pages, but neither gives its підчерга or streets.
  The first repeats LOE's schedule; the second was last updated in 2023.
- The council's address register (data.loda.gov.ua, CC BY) has 73 entries for the whole community
  and no coordinates, so it cannot place houses on the map.

## Address match with OpenStreetMap
- 64,871 building outlines in the Lviv box; 30,179 (47%) have a street and house number.
- 1,208 of 1,391 OSM street names match an LOE street, covering 89.3% of addressed buildings.
- On 29 sampled streets (616 buildings): 75.8% one subqueue, 1.8% mixed, 22.4% no match.
- The live-lookup sample above is superseded by the full PDF figures. Better house-number
  matching and filling from neighbours may raise coverage (untested).

## City address register (added 2026-12-14)
- «Адресний реєстр» on the Lviv open data portal (`/dataset/adreslviv`), run by the city's
  state registration office. Licence: Creative Commons Attribution (credited in the About
  panel and the building layer). Updated weekly. One row per assigned address, with street
  type, short name, number, «корпус» and a WGS-84 point (`x` lon, `y` lat).
- Scripts get a Cloudflare bot check on the portal; the CSV is saved by hand as
  `data/register.csv` (8.1 MB, 29,973 Lviv rows on 2026-12-14). The portal says field names
  will change.
- 73% of its addresses match an LOE house. Where an OSM building has both, the subqueues
  agree for 99.7% (18,641 of 18,699).
- Import: a point inside an outline gives that outline its address; a point inside none goes
  to the nearest unaddressed outline within 10 m. Used only where OSM gives no LOE match.
  Coloured outlines 20,744 -> 22,428 (+1,684); places with a subqueue 1,170 -> 1,220.
- The rest of the uncoloured outlines are mostly sheds and garages (median 98 m2), which no
  register lists.

## Places
- OSM: 1,530 cafes, restaurants, fast food, bars, libraries; 605 with opening hours.
- Overture 2026-11-18: new food, drink and library places on top of OSM, by confidence:
  0.5+ adds 510 (+33%), 0.75+ adds 237 (+15%), 0.9+ adds 87 (+6%).
  Matching is approximate (distance and transliterated name); stale entries not checked.
- Foursquare open data not checked separately.
- No generator dataset found.

## Building layer size
Simplified GeoJSON of all outlines: 14.9 MiB, 2.0 MiB gzipped. Fits Cloudflare Pages (25 MiB per
file).

## SvitloBot
Map data closed to third parties since 2026-12-01: https://svitlobot.in.ua/api

## Phase 1 import results (2026-12-13)
- 1,257 Lviv streets, 25,030 houses.
- OSM addressed buildings in Lviv (26,437): 76.5% one subqueue, 2.0% several, 21.5% none.
  Nearby towns (3,742 buildings) are excluded: the spike gave many of them Lviv subqueues.
- Agreement with saved live lookups: 95.3%; differences are on Брюховицька and Беринди П.
- 200 sampled live addresses through the local API: 162 same, 6 different (those two streets),
  32 not in LOE's PDF at all (mostly Бойківська). The app needs a manual subqueue choice.
- Places: 1,921 (1,432 OSM, 489 Overture), 599 with opening hours, 51 junk entries filtered.
  Overture gives no operating status, so closures are unfiltered.
