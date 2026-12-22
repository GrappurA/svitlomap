# Івано-Франківськ: the company's address form, result

Part B of [lviv-frankivsk-coverage-plan.md](lviv-frankivsk-coverage-plan.md). Local only: nothing loaded, deployed,
committed or pushed.

## Progress
- [x] B1 pilot
- [x] B2 `ivano_frankivsk/{form,answers,lookup_grey}.py` and tests
- [x] B3 full run (2026-12-22, log `data/ivano-frankivsk/lookup/run.log`)
- [x] B4 rebuild, update SQL, checks

**LOADED and deployed 2026-12-22 14:36 (Worker `65410320`): do not load again.**

Seed before the form (equals the live counts, 1,164 streets and 25,393 house rows) and the old `data/out` files are
in `data/ivano-frankivsk/before-form/`. **Do not overwrite that folder.**

## Result
**68 more buildings are coloured, well under the plan's estimate of about 200**: the form knows few of the grey addresses.

| Buildings | Before | After |
|---|---|---|
| Coloured (all outlines) | 5,904 | 5,972 |
| Grey among 6,563 addressed | 659 (10.0%) | 591 (9.0%, plan hoped about 7%) |

No building lost or changed a colour. 17 of 707 places got a підчерга from their building.

| 606 grey addresses (632 buildings) | |
|---|---|
| Got a підчерга | 65 (59 by the first spelling, 6 by the second) |
| Not found | 502 |
| Not asked: two streets of one name | 25 |
| Found, no підчерга given | 9 |
| Several підчерги | 5 |

The run stopped once, at about address 120, on **HTTP 400** for «П.Сагайдачного,78»: the form's own JSON «Інформація
про чергу не знайдена», empty queue, empty schedule. It gave the same answer when asked again, and a known address asked
right after answered 200, so it is no block. `form.judge` accepts exactly that shape as «not found»; any other 400 still
stops the run. No 403, 429 or bot check. Pause 1.6 s, one request at a time.

## Files
In `data/seed/` (gitignored):

| File | What | Writes, about |
|---|---|---|
| `ivano-frankivsk_update.sql` | 10 streets and 65 house rows in, nothing out | 205 |
| `ivano-frankivsk_update_rollback.sql` | takes them out again | 205 |

After the load: **1,174 streets, 25,458 house rows**. The places SQL is unchanged, so it needs no load. The new
colours on the map come from `data/out/ivano-frankivsk/`, which goes with a web build and deploy.

## Load (only after a yes), in `apps/worker`
Not while the Хмельницький load runs (02:20 Kyiv, 2026-12-23).

1. Note the restore point and check the rows (expect 1164 and 25393):

```powershell
npx wrangler d1 time-travel info svitlomap
```
```powershell
npx wrangler d1 execute svitlomap --remote --command="SELECT (SELECT COUNT(*) FROM streets WHERE city='ivano-frankivsk') s, (SELECT COUNT(*) FROM houses WHERE city='ivano-frankivsk') h"
```

2. Load once, then repeat the count (expect 1174 and 25458):

```powershell
npx wrangler d1 execute svitlomap --remote --file=../../data/seed/ivano-frankivsk_update.sql
```

3. Build and deploy the web app. **A deploy from this folder also carries Полтава's new map and the Lviv session's
   changes**; decide on those first.

Rollback (then deploy the previous web build):

```powershell
npx wrangler d1 execute svitlomap --remote --file=../../data/seed/ivano-frankivsk_update_rollback.sql
```

## Checks
- All 68 new buildings (fewer than 50 + 18, so all) against the raw answers: asked address, note, підчерга and
  settlement match on every one. The house number also matches the OSM tag on 67. The other, in Крихівці (OSM way
  300648081), is tagged «166-А» with no street; it holds the OSM address points «площа Двір, 1» (village council,
  library, post), and the import's existing rule gives it that address. 6.2.
- Both SQL files on a separate local database: 1,164 / 25,393 -> 1,174 / 25,458 -> back -> forward again, counts and a
  checksum of the house rows equal.
- Local app: «Двір» is found in search, house 1 shows підчерга 6.2.
- Python tests 288 OK, JS tests 926 OK, type check OK, web build OK.
- Other cities: Вінниця, Хмельницький and Полтава files equal the hashes taken before the work; Полтава's update SQL,
  made again with the shared code, is byte for byte the same. The Lviv files differ: the Lviv session changes them.

## Not checked
- Nothing was loaded, deployed, committed or pushed; the live database counts were not read again.
- The colours are the form's word only; nothing second confirms them.
- The new map colours were not looked at on screen, only search.
- The 502 «not found» addresses were not tried beyond two spellings.
- Seen in search: the square reads «площа Двір пл. (Крихівці)», with the type twice.

## Pilot (2026-12-22)
| 40 known houses (14 in villages) | |
|---|---|
| Same підчерга as our map | 38 |
| Several підчерги (4.2 we show is one of the two) | 1 |
| Not found | 1 |
| Different | 0 |

20 grey houses: 3 got a підчерга, 17 not found.

**«Лісова 1»** is two different houses. Вовчинець's answers 2.2, as on our map. «Івано-Франківськ,Лісова,1» is the city
street in Опришівці (the grey building stands about 600 m from that suburb's OSM point), which the PDFs list as
«Лісова ОПР», 6.2. The form answers 6.2 for «Лісова ОПР» and for plain «Лісова».

## What the form turned out to do
- Several підчерги come as **HTTP 300** with `hasQueue: "many"`, not 200. The first pilot run stopped on it (the code then
  treated it as unexpected); it is the form's documented answer and no block, so `form.judge` now accepts exactly that
  shape and nothing else with 300.
- It ignores letter case («148а» = «148А») but not a hyphen («148-а» is not found).
- It ignores the district code the PDFs put after some names (ОПР Опришівці; also КР, МК, УГ).
- So a name shared by two streets of a settlement is not asked about: two types (вулиця / площа, провулок), or a plain
  and a coded name («Джерельна» and «Джерельна ОПР», 14 grey addresses). 25 addresses in all.
