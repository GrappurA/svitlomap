# Lviv and Івано-Франківськ: more coloured buildings

**Status: approved 2026-12-22; A and B are LIVE since 2026-12-22 14:36 (Worker `65410320`). Results: `lviv-spellings-result.md` and `frankivsk-form-result.md` in this folder. Going live needs a separate yes.**

Goal: colour more addressed buildings in both cities, for free, with exact data only.

| City | Way | Grey now | Expected gain | Grey after |
|---|---|---|---|---|
| Lviv (A) | Match streets LOE's list spells differently | 5,250 of 26,437 (19.9%) | about 250 buildings (measured) | about 18.9% |
| Івано-Франківськ (B) | The company's address form | 655 of 6,563 (10.0%) | about 200 (sample; rough range 100-350) | about 7% |

A and B are independent: approve, change or drop each on its own.

## What was checked, 2026-12-22
**Lviv.** The grey buildings, from the saved files (OSM, register, LOE's PDF):

| Reason | Buildings |
|---|---|
| Street matched, house number not in LOE's list | 4,055 |
| Street not matched | 1,117 |
| House number not readable | 78 |

LOE's PDF has some of the unmatched streets under another spelling or an old name. Trying 33 pairs coloured 253 buildings
that are grey today; the register's own gain is already taken off.

**Івано-Франківськ.** The «Усі споживачі» tab of <https://svitlo.oe.if.ua/> takes settlement, street and house:
`POST https://be-svitlo.oe.if.ua/schedule-by-search` with `accountNumber=` (empty), `userSearchChoice=pob`,
`address=Івано-Франківськ,Галицька,25`.
- No login, no bot check. The page's `robots.txt` allows everything; the feed's own answers 403, so it states no rules.
  No terms were looked for.
- 34 requests, 1.5 s apart, no 403 (or 429) on the form.
- 8 houses we colour: 6 the same підчерга, 2 not found (404).
- 20 picked as grey; 2 of them were not (the same address is coloured on another building). Of the other 18, **6 got a підчерга**.
- Exact: made-up numbers («Юності 999», «Юності 23Я», «Галицька 25Я») are refused; an address with several підчерги says
  so (`hasQueue: "many"`).
- **One warning:** «Лісова 1» answered 6.2, while a building with that address is 2.2 on our map. Not explained; the
  same street name in a village is a possible cause. Step B1 settles it.

## A. Lviv: street spellings
No network needed.

**Rules**
- A pair is used only with evidence that both names are one street: a plain spelling variant of the same name, or an OSM
  `old_name`. The evidence is written next to each pair.
- Where LOE's houses for the street do not fit the street on the map, or two streets could be meant, the pair is dropped.
- House matching stays as it is. No building already coloured may change.

**Pairs that gave something in the test (OSM -> LOE)**

| Kind | Pairs |
|---|---|
| Spelling | Прогулянкова -> Прогулкова; Корпанюків -> Карпанюків; Дубовицька -> Дубровицька; Ріпина -> Рєпіна І.; Загули -> Загула Д.; Ігоря Дашка -> Дашка Ігора; Сушко-Скачківської -> Сушко-Скачківської (Біл.); Грабʼянки -> Грабянки Г.; Дріжджова -> Дріжджева; Йозефа Шафарика -> Шафарика П.; Медвецького -> Медведецького Ю. проф.; Зиґзаґ -> Зигзаг; Білінського -> Білинського М.; Раппопорта -> Раппапорта Я.; Кордуби -> Кордуби; Аґрусова -> Агрусова; Коцка -> Коцька; Фредро -> Фредра О.; Ґонти -> Гонти І.; Ґрунтова -> Грунтова; Генерала Кульчицького -> Генерала Сергія Кульчицького; Агабек-Заде -> Агабек Заде |
| Old name in OSM | Омеляна Пріцака -> Східна; Бонна -> Абхазька; Богдана Кріля «Пірата» -> Тролейбусна |
| Doubtful, check first | Амвросія Ждахи -> Ждахи М. (another initial); Івана Павла II (LOE has it as a майдан, OSM as a проспект and a майдан) |

**Steps**
1. Check every pair by hand against the map and LOE's rows. Also go through LOE's 131 streets that no OSM street matches,
   for pairs the test missed.
2. `scripts/import/addresses/aliases.py`: the pairs with their evidence. `streets.py` uses them only for names it could
   not match itself. Tests: a pair works, a normal match is never overridden, a pair naming an unknown LOE street stops the import.
3. Keep copies of today's seed and `data/out` files, rerun addresses, places and zones, compare: which buildings gained a
   colour, and that none lost or changed one. Search should also find these streets by their OSM names.
4. An update file with the changes only, and its rollback, with a write count, as for Полтава. Reloading all of Lviv
   writes about 84,000 rows, too close to the free 100,000 a day.

## B. Івано-Франківськ: the company's form

**Rules** (the same as [poltava-form-plan.md](poltava-form-plan.md))
- One request at a time, at least 1.5 s apart, every raw answer kept in `data/ivano-frankivsk/lookup/`, so a stopped run goes on.
- A 403, 429, captcha, bot check or unexpected page **stops the run. No workaround.** A 404 with the form's own «не
  знайдена» text is a normal answer.
- Ask only about grey addresses, with the settlement the building stands in.
- Accept only one clear підчерга (`hasQueue: "yes"`, 1.1 to 6.2) whose note repeats the address asked. «many», empty or
  anything else stays grey.
- An answer colours only that address. No neighbours, no whole streets. What the PDFs colour is never changed.
- The form gets no street type. Where a settlement has two streets of one name (вулиця and провулок), its answer is not used.

**Steps**
1. **Pilot, about 60 requests:** 40 known houses, among them villages and same-name streets, and 20 grey ones. Explain «Лісова 1».
   Go on only if every known house that gets an answer matches the PDFs, or the difference is explained.
2. `ivano_frankivsk/form.py` (requests, cache, stop on a block), `answers.py` (raw answer -> accepted or the reason, pure)
   and `lookup_grey.py` (runner). Reuse Полтава's grey list and overlay where they fit, moving shared parts to `citylist/`
   without changing Полтава's output. Tests for the pure parts.
3. The full run: about 650 addresses, plus a second try with another spelling (an initial, `old_name`, 7-А / 7А) for those
   not found. At most about 1,300 requests; an estimate from the pause alone is 20-40 minutes, in the background.
4. Rebuild addresses, places and zones; an update file with its rollback and write count. It must start from the rows
   that are live now, villages included.

## Checks before asking to go live
- Python and JS tests, type check, web build.
- 50 random newly coloured buildings per city against the source (all, if fewer): 0 mismatches.
- Every other city's `data/out` and `data/seed` files unchanged.
- Both SQL files, forward and back, on a local database; one new address per city found in the local app.

## Going live (a separate yes)
- **A deploy from this folder also carries Полтава's new map**, whose addresses are not loaded. Decide that first
  ([poltava-form-plan.md](poltava-form-plan.md)).
- Not while the Хмельницький load runs (02:20 Kyiv, 2026-12-23), and count its 52,100 writes in that day's 100,000.
- Database: note the restore point, load each update once, check the counts. Then deploy the web app.

## Order and who does it
User, 2026-12-22: two separate sessions, side by side in this folder, each touching only its own files. The planning session updates the handoff from their result files.

## Not in this plan
- **The 4,055 Lviv houses missing from LOE's list.** LOE's address lookup shows a Cloudflare bot check after a few dozen
  requests, and we do not get around it. The free way is asking LOE for the full list or for access; a letter can be
  drafted on request.
- **Village buildings with no house number in OSM.** The form gives no positions, so it cannot place them. The city's map
  site `smartcity.mvk.if.ua` is behind a bot check; the user can look at it in a normal browser
  ([more-sources-research.md](more-sources-research.md)).
