# Lviv: streets LOE spells differently (part A), result

**LIVE since 2026-12-22 14:36 (Worker `65410320`), update loaded: do not load it again.** Details in [session-handoff.md](session-handoff.md).
Plan: [lviv-frankivsk-coverage-plan.md](lviv-frankivsk-coverage-plan.md). No request was sent to LOE.

## Numbers

| Lviv | Before | After |
|---|---|---|
| Coloured buildings | 24,758 | 25,155 (+397) |
| Addressed buildings that are grey | 5,250 of 26,437 (19.9%) | 4,934 (18.7%) |

- +397 buildings: 316 with an OSM address, 81 coloured from the city register's points. The plan expected about 250.
- No building lost or changed a colour, and no outline moved.
- 389 house rows got a position (they had none). No house row was added, removed or given another підчерга.
- 41 streets got more search words (the map's and register's names). None lost a word.
- 5 places gained a підчерга; none lost or changed one.
- **Block background (zones): +35.8 ha coloured, none uncoloured, and 1.1 ha now has a different підчерга.** A block
  takes the підчерга of most of its building area, so newly coloured buildings can tip it. Those 1.1 ha were not
  looked at one by one.
- Оброшине's files are unchanged.

## Street pairs
44 pairs used, in `scripts/import/addresses/aliases.py`, each with its evidence: a spelling variant, the city
register calling the same buildings by LOE's name, or an OSM `old_name`. A pair applies only to a name the normal
matching could not match.

**Gain per pair** (buildings): Прогулкова 28, Куровця 41, Гузара 28, Сушко-Скачківської 21, Східна 21,
Дубровицька 20, Рєпіна 20, Караффи-Корбут 19, Дашка 18, Грабянки 17, Загула 14, Карпанюків 13, Дріжджева 13,
Гусяк 12, Шафарика 9, Медведецького 8, зимновідська 8, Коцька 8, Кука 8, Абхазька 8, Тролейбусна 8, Зигзаг 6,
Кульчицького 6, Ждахи 5, Арсенича 5, Раппапорта 4, Ющенко 4, Берестейської унії 4, Білинського 3, Агрусова 3,
Грунтова 3, Дубнівська 3, Кордуби 2, Фредра 2, Гонти 2, Агабек Заде 1, майдан Івана Павла II 1,
Данила Галицького 1.

**Six pairs that colour nothing, kept:** Діаманда, Щоголева, Леннона, Кольберга, Ботєва, Ангелів. The register already
coloured these buildings; each pair only makes search find the street by the map's name too.

**The plan's two doubtful ones, both kept:**
- Амвросія Ждахи -> «Ждахи М.»: the initial differs, but the register calls the same buildings «М. Ждахи», and 13 of
  14 numbers are in LOE's list.
- Івана Павла II: the square only (1 building). The avenue of the same name is not paired.

**Dropped: Ґрюнвальдська -> «Грюнвальдська».** LOE's only house there is 5-А. The map street has 1 to 12 and 11-А,
none of which is in LOE's list, and the pair coloured nothing.

## Checks
| Check | Result |
|---|---|
| 50 random newly coloured buildings against LOE's parsed Львів rows | 0 mismatches (36 by OSM address, 14 by register) |
| Python tests | 288 passed |
| JS tests | 926 passed |
| Type check, web build | passed |
| Update, rollback, update again on a local D1 | each state equals its seed file exactly |
| Search in the local app | «Прогулянкова» offers «вулиця Прогулкова»; house 32 shows підчерга 1.1 |
| Other cities' `data/out` and `data/seed` (35 files) | unchanged; only the 5 Lviv files differ |

## Files
- Code: `scripts/import/addresses/` — `aliases.py`, `colour.py`, `test_colour.py`, `export_update.py` (new);
  `streets.py`, `test_streets.py`, `run.py` (changed).
- Data (not in git): `data/seed/addresses.sql`, `data/out/{buildings.geojson,streets.json,places.json,zones.geojson}`,
  `data/seed/lviv_update.sql`, `lviv_update_rollback.sql`.
- Copy of the files as they were: `data/lviv-before-spellings/`.

## Going live (needs the user's yes)
The database part is **about 2,416 writes** (389 house rows and 41 streets, each removed and inserted again).
The colours, blocks, places and search names go out with the web deploy.

A deploy from this folder also carries whatever else is unfinished in it (see the plan: Полтава's new map, and the
other sessions' work).

From `apps/worker`. First note the restore point:

```powershell
npx wrangler d1 time-travel info svitlomap
```

Load the update once:

```powershell
npx wrangler d1 execute svitlomap --remote --file ../../data/seed/lviv_update.sql
```

Then build and deploy the web app as usual. To take the database part back:

```powershell
npx wrangler d1 execute svitlomap --remote --file ../../data/seed/lviv_update_rollback.sql
```

## Not checked
- Checked before the load: the live Lviv rows did NOT equal `data/lviv-before-spellings/addresses.sql`. Live lacked 1,036
  house positions and some search words; no підчерга differed and none of the update's 389 rows was affected.
- The 50 buildings were checked against the rows parsed from LOE's PDF, not against the PDF pages or LOE's live
  lookup. No street was checked on the ground.
- The local app was not looked at on a phone, and hours there were old (no scheduled run locally).
