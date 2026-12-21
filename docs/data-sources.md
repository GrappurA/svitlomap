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

## Вінниця + Стрижавка (Вінницяобленерго, VOE), checked 2026-12-19
Downloaded 2026-12-19 (user's go) into `data/vinnytsia/` (gitignored); results below under «Downloaded».
- **Subqueues:** the same 12 as LOE (1.1 to 6.2), so the app's model fits.
- **Address list (good):** official «ГПВ ВОЕ 2026-2027 (з 1 жовтня 2026 року по 1 квітня 2027 року)» on
  <https://voe.com.ua/informatsiya-pro-cherhy-hrafika-pohodynnykh-vidklyuchen-hpv-1>, file
  <https://voe.com.ua/sites/default/files/2026-09/gpv-2026-2027-na-sayt.pdf> (436,332 bytes, last
  modified 2026-09-28). VOE's news posts tell people to find their address and subqueue in it.
  Answers scripts (200). Columns and whether Стрижавка is listed: not checked (not downloaded).
- **Daily hours (the blocker):** VOE's news posts («Введення ГПВ», «Зміни по ГПВ») only announce that
  outages apply, with a stock picture, no hours. The hours are only on:
  - `disconnection.voe.com.ua` (search by address/EIC/account): Cloudflare bot check
    (`Cf-Mitigated: challenge`) for scripts, and the browser pane stayed on the check too. Do not try
    to get around it.
  - VOE's Viber (`chats.viber.com/patvoe`) and Telegram bot (`t.me/pat_voe_bot`): not checked.
  - The customer cabinet `vn.e-svitlo.com.ua`: needs a login.
  - Aggregator alerts.energy shows per-subqueue hours for the oblast and the Вінниця community; it
    refused our script (TLS closed). Its source and terms are unknown.
- **Stale news:** cvd.vn.ua wrote about 2026-12-18 that ГПВ do not apply in Вінниця, while VOE's own
  post of 2026-12-18 says they apply on 19.12 for the whole oblast. Partial-city emergency outages
  (ГАВ) also happen («У частині Вінниці запроваджено графіки аварійних відключень»).
- **voe.com.ua robots.txt** disallows `*/api/`, `/search/` and admin paths, not `/sites/default/files/`
  or news. No terms of use checked yet.
- **City address register:** «2.41. Адресний реєстр» of the Вінниця city council
  (<https://opendata.gov.ua/dataset/b6734ef3-706a-4441-932e-01b77d5d875d>, also on data.gov.ua as XLSX,
  CC BY per the search listing). Tagged «координати»; columns not checked. Стрижавка: not checked
  whether it is in the Вінниця community or its own.
- **Buildings and places:** OSM (Overpass), the same route as Lviv; not fetched yet.

### Downloaded 2026-12-19 (`data/vinnytsia/`)
- `voe-gpv.pdf` (436,332 bytes) and its text `voe-gpv.txt`. 34 pages of free text, no table: per
  service area («СО»), «N черга» headings, then lines starting with a subqueue (`1.1`) and a list like
  «вул. Соборна 1,6-17,15а,19-27». Вінниця city is «СО "ВМЕМ"» (pages 1-6): streets with house
  ranges, also named sites (schools, «ЖК "Набережний квартал 2"», «Педуніверситет»). Стрижавка is in
  «СО "ВЦЕМ"» (pages 7-9) by **street name only, no house numbers**, and some of its streets are under
  two subqueues (e.g. 1.1 and one of 4.x). Far shorter than LOE's 986 pages, so coverage will be lower.
- `register.xlsx` (851,050 bytes, data as of 2024-01-01) + `register-structure.xlsx`: **no
  coordinates**, only 6,812 addresses assigned by council decisions (not every house), the Вінниця
  community only (no Стрижавка). Holds **applicants' names**: never use or publish that column. Little
  use for placing houses.
- OSM via Overpass, box 49.185-49.335 N, 28.365-28.595 E (Вінниця relation 361818, Стрижавка relation
  5257894), queries as for Lviv: `osm-buildings.json` 76,446 outlines (Вінниця box 68,143, 21,965 with
  street + number, 32%; Стрижавка box 4,681, only 173 addressed); `osm-places.json` 535 places
  (245 cafes, 157 restaurants, 86 fast food, 25 bars, 22 libraries), 246 with opening hours;
  `osm-roads.json` 4,278 roads and railways. Overpass gave 502 for big boxes; fetched in 3 parts.
  Shell tip: pass Cyrillic Overpass queries as a UTF-8 file (`--data-urlencode data@file`).
- Стрижавка matching would have to go by named road lines near each building, not addresses.
- `disconnection.voe.com.ua`: the check does not pass in the browser pane, not even by hand (user,
  2026-12-19). The user counts it as the only trustworthy hours source. A Worker cannot read it while
  the bot check stands, and we do not get around it, so using it needs VOE's permission or access
  (e.g. letting our Worker through, or a feed). Open: ask VOE, and/or look at it once in the user's
  own Chrome to see its fields.
- Not done: Overture places for the box.

### Hours source: Svitlobot only (user, 2026-12-19; replaces the choice below)
svitlo.live answers HTTP 403 to the Worker and to GitHub's runners (only the user's PC gets 200), so the
comparison job was dropped and **Svitlobot timetables are the only hours source for Вінниця, with no
backup.** If Svitlobot fails: feature 4 rules (old hours up to 3 days with the red banner, then grey)
plus a Worker error log. Reader kept: `packages/shared/src/{hour-slots,svitlobot-parse}.ts`,
`apps/worker/src/vinnytsia/{svitlobot-client,fetch-text}.ts`. Details: [vinnytsia-compare-plan.md](vinnytsia-compare-plan.md).

### Hours source chosen: svitlo.live (user, 2026-12-19; SUPERSEDED, see above)
<https://svitlo.live/vinnitsya>, an unofficial site covering every oblast (ad-funded, Google AdSense).
- **Readable by scripts:** 200, about 74 KB, plain server-made HTML behind Cloudflare without a bot
  check. robots.txt allows everything. No JSON feed found (`main.js` makes no data calls).
- **Shape:** for each of the 12 subqueues, a «Графік на сьогодні» and «Графік на завтра» table
  (`table.graph`), one row of 24 hour cells, each `td.on`, `td.off` or `td.noinfo` («-», tomorrow not
  published). The date heads the row (`19.12.2026`). Example 2026-12-19, 1.1 off 08-10, 12-16, 18-22.
- **Limits:** whole hours only, so VOE changes such as «з 16:15» or a 1 h 45 min extension get
  rounded in some way we cannot see. No "updated at" time on the page, so feature 4's «Оновлено о»
  would have to use our own check time. It does not name its source; it says it updates daily and
  when power companies send new data. One page per town, but VOE's subqueues are oblast-wide, so the
  Вінниця page should serve Стрижавка too (not confirmed).
- **Terms:** no terms page (`/terms` 404); the privacy page says nothing on reuse; a contact page
  with a support email (hidden by Cloudflare's email protection). As with LOE, no terms is not
  permission: worth asking them by email and crediting svitlo.live in the app.
- Not checked: how fast it follows VOE changes, whether its hours match VOE's site.

### More hours sources (checked 2026-12-19)
- **Svitlobot timetables** (<https://github.com/Svitlobot-official/timetables>), licence **CC BY 4.0**
  (credit «Світлобот», https://svitlobot.in.ua, and say if changed). `vinnytsia/<1.1..6.2>.json`, raw at
  `raw.githubusercontent.com/Svitlobot-official/timetables/main/vinnytsia/1.1.json`; updated every 10 min
  on change. Per day 24 `slots` (0 on, 1 off all hour, 2 off first 30 min, 3 off second 30 min; `null`
  not published) plus `outages` intervals, Kyiv time; `updated_at` and `source_updated_at`. Week
  Monday-Sunday, `history/` archive. Its Вінниця source is vn-progr (below). Not to be confused with the
  closed SvitloBot map API.
- **vn-progr/gpv-voe-vinnytsia** (<https://github.com/vn-progr/gpv-voe-vinnytsia>): a GitHub Action
  logs into VOE's cabinet (e-svitlo.com.ua) with its author's account and commits
  `data/Vinnytsiaoblenerho.json` every 3 min (12 groups, today + tomorrow, values yes/no/maybe/first/
  second, `lastUpdated`). README says MIT; GitHub detects no licence file.
- **Disagreement, 2026-12-19:** Svitlobot and vn-progr show **no outages on 18 and 19 Dec** for 1.1 (full
  days of outages 14-17 Dec); svitlo.live shows 1.1 off 08-10, 12-16, 18-22 on the 19th, the same as
  the national Укренерго list on TSN. VOE's post says ГПВ apply on 19.12; cvd.vn.ua says they do not
  apply in Вінниця city. Unresolved: which source is right, or whether city and oblast differ.
- Others seen, not checked: alerts.energy, kolybude.com/vinnytsia, bezsvitla.com.ua,
  fastiuk/ukraine-energy-monitor (Home Assistant library, `vinnytsia-oe`) and its status repo.

### More address data for the grey share (checked 2026-12-19, nothing downloaded into the project)
Вінниця is 58.7% grey after the import (bar ≤25%). Looked for more address → підчерга data:
- **VOE PDF 2026-27:** used up. Чикаленка, Миргородського, Садовського and other private-house
  districts are not in it at all; district lines («р-н Тяжилів …») are already read.
- **VOE PDF 2025-26 (winter):** its Cyrillic has no text layer (only digits extract); the numbers
  match the 2026-27 list line by line, so it is the same list. Not worth OCR.
- **VOE's address lookup** (`voe.com.ua/disconnection/detailed`): now redirects (301) to
  `disconnection.voe.com.ua`, behind Cloudflare's bot check. Not usable without VOE's permission; we do
  not get around it. (The bot 2pasha/lighter used its read_city/read_street/read_house endpoints before.)
- **Aggregators** (alerts.energy, bezsvitla.com.ua, kolybude.com, vb.ua): address search over their own
  partial databases, no terms or licence found. Not a source.
- **GitHub:** no public VOE address → підчерга dataset (vn-progr and OE_OUTAGE_DATA hold hours only).
- **Our own data:** grey addressed buildings inside an already coloured zone are 1,602 of 21,670; giving
  them the zone's підчерга would only reach 52.7% grey. Most grey buildings are whole districts with no
  coloured neighbour.
Left: ask VOE for the full list or access to its lookup; let users share the підчерга they pick by
hand (a new feature); or launch with the grey share as a named exception (choosing the підчерга by
hand already works). User to decide.

### More address data (checked 2026-12-19)
- Overture addresses: Ukraine not covered (41 countries, no UA).
- City geoportal map.vmr.gov.ua (Leaflet, address search); its API folder `gisapi.vmr.gov.ua/OpenData/`
  answers 403. No documented open address layer found.
- Council datasets (data.gov.ua org `vinnytska-miska-rada`, 3,525 sets): lists of apartment buildings
  per management company and ОСББ lists (addresses, no coordinates); zoning plans as SHP. Little gain
  over OSM, which already has most apartment blocks; the gap is private houses.
- Стрижавка: no open register; its council site (stryzhavska-rada.gov.ua) posts address decisions.
- OSM address points (not on outlines): count not done, Overpass gave 502/504 repeatedly.

## Івано-Франківськ (Прикарпаттяобленерго), checked 2026-12-21
As easy as Lviv, far easier than Вінниця. Address import built 2026-12-21 (`scripts/import/frankivsk/`, see
[running.md](running.md)); the rest is planned in
[frankivsk-launch-plan.md](frankivsk-launch-plan.md).
- **Subqueues:** the same 12 (1.1 to 6.2).
- **Address list (good):** 12 official PDFs, one per subqueue, for 01.10.2026 to 01.04.2027, on
  <https://oe.if.ua/uk/sections/5e9f1c5fdb9c42704449b999> under «Графіки погодинних вимкнень». Ignore the
  «Графіки аварійних вимкнень» files there: a different, 10-queue list. Real tables with a text layer; every
  row has черга, підчерга, район, settlement, street, houses. pdfplumber reads 15,226 rows for the oblast.
- **Read with our own Lviv code** (`addresses/catalog.py`): the city has 445 streets and 10,713 houses, 311
  of them under several subqueues; 477 entries skipped, mostly «б/н». Listed as separate settlements:
  Крихівці 2,384 houses, Угорники 1,971, Вовчинець 1,499, Микитинці 1,121, Хриплин 642.
- **Live lookup agrees:** 12 random city houses, 12 the same as the PDF. It is a POST to
  `be-svitlo.oe.if.ua/schedule-by-search`; no bot check seen. Request limits not tested.
- **Hours, two sources:** official JSON `be-svitlo.oe.if.ua/schedule-by-queue?queue=1.1` (today and tomorrow,
  from/to times, approval time), and Svitlobot `ivano_frankivsk/<1.1..6.2>.json` (CC BY 4.0, archive since
  2026-11-16). Both gave the same hours on 22.12 for all 12. Not tested from a Cloudflare Worker.
- **City address register** (data.gov.ua, CC BY, `c38eb2a8-dd9e-4e8c-87b4-4293270697c7`): about 1,000 rows, no
  coordinate columns, and has an applicant name column (never use it). Little use.
- **Terms:** not looked for. robots.txt of `svitlo.oe.if.ua` allows everything; `oe.if.ua` disallows
  `*/shutdowns_table` and a few others, not the PDFs.
- **Grey share: 8.2%** of addressed buildings (Lviv 21.5%, Вінниця 58.7%). OSM has 17,168 outlines in the city
  (relation 2362670), 5,956 with street and number: 88.0% one subqueue, 3.8% several, 1.0% street not found, 6.9%
  house not listed, 0.4% number not readable. With Lviv's matching unchanged it was 18.5%.
- **Of all outlines 31.8% are coloured**, as most have no address in OSM. 1,930 more have a number but no street;
  taking the street from the nearest road is untested.
- **What the matching adds:** renamed streets by OSM's `old_name` (the PDF still has Реміснича for вулиця
  Дмитра Павличка), first names on one side only, «18 к38» = the PDF's `18/38`, «ОПР» (Опришівці) dropped.
  КР, МК and УГ mark village streets and are not matched to the city's.
- **Checked against the live lookup:** 34 random coloured buildings, 30 the same, 0 different, 4 not found there.
- **OSM route:** both Overpass servers failed on 2026-12-21, so `fetch.py` uses the OpenStreetMap API in 99 small
  boxes, as for Оброшине.
