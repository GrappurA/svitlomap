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
  Rechecked 2026-12-28 (page sent by the user): still the only file there, same size and date.
- **Status line on voe.com.ua (seen 2026-12-28):** the page header has «Стан енергосистеми» (block `accident-info`): a text saying whether hourly outages apply,
  and the period («Прогнозований період: 06:00-23:59»). No hours per subqueue. It might also show ГАВ: not proven, only this one text was seen.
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
**Exception, 2026-12-21:** the user supplied a file of 974 answers (956 used) they collected from this lookup and approved its
use ([vinnytsia-voe-answers-plan.md](vinnytsia-voe-answers-plan.md)). The rule stays: our code does not fetch from it.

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

## Івано-Франківськ (Прикарпаттяобленерго), checked 2026-12-22
- **Address list:** 12 PDFs, one per підчерга (`1.1.pdf` … `6.2.pdf`, winter 2026-27), linked under «Графіки
  погодинних вимкнень» on <https://oe.if.ua/uk/sections/5e9f1c5fdb9c42704449b999> (the page needs
  `curl --compressed`; `robots.txt` does not ban `/uploads/`). Saved to `data/ivano-frankivsk/pdf/`. The
  «Графіки аварійних вимкнень» lists (10 черги) are another scheme and are not used.
- **Shape:** a ruled table: черга, підчерга, район, населений пункт, вулиця, будинки. 15,226 rows, oblast-wide.
  A long settlement name is printed over the street column; the parser (`scripts/import/oeif/`) reads each
  cell's characters in the order the file writes them. 1,006 rows name no house numbers: they colour nothing
  (a list of customers' addresses, so an empty cell is not «the whole street»).
- **Checked:** a second, position-based extraction of all 12 files matches row for row for the city and its ten
  villages; it differs on 250 rows elsewhere, all with over-long settlement names. 50 random coloured buildings
  agree with it.
- **OSM** (box 48.855-48.975 N, 24.635-24.795 E): 35,109 outlines, 6,451 with street and number (18%), 550
  address points (a point inside an unaddressed outline gives it its address). Big building queries time out:
  fetch in tiles, and check each answer is JSON (one server answered an error page with status 200).
- **No address register with coordinates.** data.gov.ua has two «Адресний реєстр» sets for the city (CC BY):
  `c38eb2a8-dd9e-4e8c-87b4-4293270697c7` (999 rows of address decisions) and
  `d3c522b4-28bc-4a46-95c6-55d41d44010d` (2020 XLS). Neither has coordinates, so neither can place a house; both
  hold applicants' names. Not used. (Plot numbers were tried for placing: too inexact, see
  [frankivsk-villages-plan.md](frankivsk-villages-plan.md).) The city's urban-cadastre GeoJSON sets have no addresses.
- **Street names:** the lists write surnames with initials and no street type, and some old names. OSM's
  `old_name` on roads gives the renames; spellings and typos are in `ivano_frankivsk/aliases.py`.
- **Result:** 6,550 addressed buildings: 86.5% one підчерга, 3.5% several, 10.0% grey (without the address
  points: 6,434 addressed, 636 grey, 9.9%). Grey is mostly houses the lists do not name (546) and streets not
  found (109, the largest «Української Перемоги», 27).

## Хмельницький (Хмельницькобленерго, HOE): address list read, checked 2026-12-22
- **Source:** households list of Хмельницький РЕМ, edition **18.12.2026** (replaces the 09.10.2026 one),
  linked with an XLSX twin on <https://hoe.com.ua/page/pogodinni-vidkljuchennja>, files under
  `hoe.com.ua/Content/Uploads/GPV6/{pdf,xls}/`. Local copies in `data/khmelnytskyi/` (gitignored):
  `hoe-households.pdf` (105 pages), `hoe-households.xlsx`, `hoe-non-households.pdf`.
- **Reader:** `scripts/import/hoe/` (`python -m hoe.run` from `scripts/import`) reads the PDF by its table
  lines and writes `list.json` (`settlement`, `street` with its type, `house`, `subqueue`) and `report.json`.
- **Result:** 3,729 table rows, 61,612 entries, 134 settlements; 22,599 street+house pairs in Хмельницький.
- **Check:** all rows equal the XLSX except one cell (пров. Незалежності: PDF `11,13`, XLSX `11.13`; the
  PDF is used). 50 random rows also found whole in the PDF's plain text (pdfium).
- **Changed while reading:** glued street types spaced («проїздМиру»), «проїздд» → «проїзд», «корп.1»,
  «к.1», «п.2», «під.1», «буд.4» joined to the house before, `-` and empty list items dropped.
- **Left as printed, listed in `report.json`:** 921 houses under more than one підчерга (692 in the city);
  683 numbers more than 100 above the next lower one on their street (e.g. Антонівці 334, 378; some
  may be real); 5 odd entries (`оп 217`, `12-ий км`, `5Є(2)`, `1А К1`, `1А К2`). Street spellings such as
  «шоссе» and road-kilometre "streets" are also as printed.
- **Matching must know:** a house under several підчерги has one entry for each; «шосе», «проїзд» and
  «масив» often follow no «вул.».
- **Non-household list:** also 18.12.2026, 37 pages, all 12 підчерги. Not used.
- **robots.txt:** `hoe.com.ua/robots.txt` answers with the 404 page, so no bans. No terms of use looked for.

## Полтава (Полтаваобленерго, POE): address list read, checked 2026-12-22
- **File:** «Графік погодинного відключення» 2026-10-01 to 2027-04-01, in force from 2026-12-09, 140 pages, PDF:
  <https://www.poe.pl.ua/wp-content/uploads/2026/12/HPV_26_27-hruden-onovlenyj-.sajt.pdf>. The only list linked on
  `/disconnection/hrafik-pohodynnoho-vidkliuchennia-elektroenerhii/` on 2026-12-22. `robots.txt` allows it. Terms not checked.
- **Reader:** `scripts/import/poe/run.py` (`data/poltava/list.pdf` -> `list.json`, `list-unread.json`). A boxed table: row
  number, free text. It reads the Полтава city rows and the «Полтавська дільниця РЕМ» rows (villages of the district, near and far).
- **Only 5 підчерги have addresses here:** the city's streets are only under 1.1, 3.1 and 5.1, the villages' mostly under 1.2, 3.2
  and 5.1. 4.1 has firms only; 2.x, 4.2 and 6.x have no Полтава heading at all.

| | 1.1 | 1.2 | 3.1 | 3.2 | 5.1 | all |
|---|---|---|---|---|---|---|
| houses | 2,778 | 265 | 1,588 | 201 | 1,903 | 6,735 |
| ranges | 7 | 0 | 4 | 0 | 1 | 12 |
| whole streets | 323 | 317 | 270 | 211 | 282 | 1,403 |
| whole villages | 0 | 36 | 0 | 37 | 25 | 98 |
| unread pieces | 32 | 7 | 9 | 2 | 25 | 75 |

- **Conflicts, recorded and not resolved:** 27 streets whole in several підчерги, 39 whole in one with houses in another,
  188 houses in several. A whole street in either street list is not safe to use as an answer.
- **Fields to respect when matching:** `type` is null when the document does not say or the run of names makes it doubtful;
  `type_from_run`: the type was written at an earlier street; `settlement_doubt`: a village named inside a city row, after
  which the row may slide back to city streets («с.Щербані …, Європейська,233»); `sides` of a range is always `unknown`,
  as the document never says. «К.Шосе» is read as Київське (both spellings are in the document); «Х.Шосе» is left as `Х.`.
- **Checks:** 65 random entries (13 per підчерга, `sample.py`) against the plain page text: 0 wrong. Every number in the
  rows ends up in the list or the report, except digits in firms' names. What was not checked: whether the document itself is right.

### Полтава: matching to OSM (`scripts/import/poltava/`), 2026-12-22
- **1.1, 3.1 and 5.1 only is right, the list is not partial:** an October copy of the first edition
  (<https://romodan-gromada.gov.ua/news/1790574313/>) has the same headings.
- **A street without houses means the whole street.** Evidence: 39 of 41 answers of the company's own address form agreed
  on random unlisted houses of such streets. **Whole in one підчерга, houses in another:** the form contradicted «the rest is
  the whole street's» in 4 of 9 answers, and the document never calls such houses exceptions, so only named houses count.
- **Company data used, besides the list:** the form's street names (Полтава 1,045 and 11 villages, `data/poltava/lookup/`).
  They settle missing types, typos (`aliases.py`) and rows whose village slid: «Щербані 1.1» is mostly city streets.
- **The address form** (`poe.pl.ua`, `/customs/search-disconnection-cabinet.php` and `disconnectinforesult-cabinet.php`)
  gives the підчерга of one household address, without login or bot check, not barred by `robots.txt`. Used only for about
  155 sample houses at first. **Since 2026-12-22, on the user's approval, also a source** for the addresses the PDF leaves
  grey: exact street and house only, about 2,200 requests, 869 accepted ([poltava-form-plan.md](poltava-form-plan.md)).
  The answer does not repeat the address, and an address with several connections gets no підчерга.
- **OSM:** Overpass only, in tiles (`fetch_osm.py`). Geofabrik's and openstreetmap.fr's extracts are barred by `robots.txt`.

### Хмельницький: matching to OSM (2026-12-22)
- `scripts/import/khmelnytskyi/` over `citylist/`; OSM fetched 2026-12-22 (28,230 outlines). Results and defaults:
  [two-cities-plan.md](two-cities-plan.md).
- The list writes full names («Яремчука Назарія») where OSM often has the surname, so most of `aliases.py` is that.
  Renamed streets come from OSM `old_name`.
- `python -m khmelnytskyi.agreement_report` (from `scripts/import`) repeats the non-household comparison.

## Чернівці (Чернівціобленерго): address pages read, checked 2026-12-23
- **Addresses:** <https://oblenergo.cv.ua/shutdowns-search/1/>, one row per house (districts 5, 6, 8, 11 hold near villages). Groups 1 to 12.
- **House positions:** the city's address register on data.gov.ua (CC BY, named in «Про застосунок»): the 2020 file has the number, the 2026 file
  today's street name; they are joined by position (at most 0.5 m apart).
- **Hours:** Svitlobot, folder `chernivtsi`, one file per group. «МЗ» (maybe on) counts as off. Details: [chernivtsi-plan.md](chernivtsi-plan.md).
