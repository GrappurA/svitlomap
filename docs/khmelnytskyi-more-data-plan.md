# Хмельницький: more address data (2026-12-22, step 1 live but hidden, addresses loaded 2026-12-23; steps 2 and 3 undecided)

User, 2026-12-22: «also look for more data for khmelnitsky». Now: 16,610 addressed buildings, 3,287 grey (19.8%).

## The gaps
| Gap | Size | What would close it |
|---|---|---|
| Addressed building, street not matched | 1,077 | street names: part of it below |
| Addressed building, number not in the company's list | 2,210 | only the company's own lookup |
| Building with no address in OSM | about 11,550, of them 8,884 in the city (garages and sheds included) | a source of addresses with coordinates |
| Listed house with no building on the map | 17,251 | the same |

## Sources checked
| Source | Result |
|---|---|
| City «Адресний реєстр», [data.gov.ua](https://data.gov.ua/dataset/041e6121-2f70-4615-8496-d6836112bd9f), CC BY, file of 2026-05-14, 44 MB, 46,127 records | Official street names, types and house numbers. **No coordinates, no cadastral numbers**, so it cannot place a building; good for checking names |
| City geoportal `gis.khm.gov.ua` (its address layer is said to draw houses as points) and the register's API on `admin-gis.khm.gov.ua` | Cloudflare blocks us. Not worked around |
| Company's non-household list | Nothing new: all its houses are in the household list |
| Company's form <https://hoe.com.ua/shutdown/queue> | Settlement, street, house; no account number, no bot check mentioned. The page was read, the form was not tried |
| Lists of renamed streets | [July 2026](https://www.xm-inside.com/statti/na-hmelnychchyni-perejmenuvaly-ostanni-80-vulycz-i-provulkiv-iz-rosijskymy-toponimamy-perelik/), [April 2022](https://ngp-ua.info/2022/04/57413) |

## Step 1 (approved 2026-12-22): four sure street matches, 194 buildings
New lines in `scripts/import/khmelnytskyi/aliases.py`. «Neighbours»: the nearest coloured building of another street
within 60 m has the same підчерга / another one.

| OSM | List | New | Neighbours | Why it is one street |
|---|---|---|---|---|
| вулиця Героя України Костянтина Михальчука | вулиця Короленка | 93 | 91 / 0 | renamed July 2026, also OSM `old_name`; missed because ten buildings still say Короленка |
| провулок Кудрянки | вулиця Кудрянки | 54 | 26 / 1 | the register knows only the «вулиця» |
| вулиця Білаша | вулиця Білаша Олександра | 31 | 5 / 2 | OSM `alt_name` is the full name |
| провулок Параджанова | провулок Параджанова Сергія | 16 | 9 / 0 | same name and type |

Expected grey: 3,287 -> about 3,093 (19.8% -> 18.6%). An estimate, the import was not run.

## Step 2 (the user decides): likely, not proven, 56 buildings
| OSM | List | New | Neighbours | Evidence |
|---|---|---|---|---|
| Річна вулиця | вулиця Річкова | 26 | 20 / 4 | the register has only Річкова |
| Лодочний провулок | провулок Човновий | 16 | 8 / 0 | the register has only Човновий; all 16 numbers listed |
| Тамбовська вулиця | вулиця Косарєвої Ніни | 14 | 5 / 2 | the register has only Косарєвої; the renaming was proposed in 2016 |

With both steps: about 18.3% grey. Recommended: leave step 2 out until a renaming decision is found.

**Rejected:** Дмитра Іваха = Шостаковича (Іваха was Жванецька, Шостаковича became Параджанова; neighbours 0 / 7);
провулок Глібова = проїзд Глібова (4 / 8); проїзди Верейського = вулиця Верейського, Ранковий, Крушельницької, Ентузіастів
(the street types are separate streets).

## Step 3 (the user decides): the two ways to a real gain
- **Ask the city** for the register with coordinates (it is already published under CC BY; architecture department). The only way found
  to give addresses to buildings that have none and to place the 17,251 houses.
- **The company's form** for the houses still grey: about 3,100 lookups. Same question as for Полтава. It may answer nothing for
  numbers the list lacks: try about 30 first.

## Order
Part 2 of the seed is due after 02:00 Kyiv on 2026-12-23. Step 1 changes streets and coordinates that part 1 already loaded, so do it
**before** loading part 2: run the import, compare with the loaded rows, write one SQL file with the changes plus part 2, count its writes
(limit 100,000 a day), then rebuild zones and places and deploy hidden.
Checks: Python tests, 50 random newly coloured buildings against the PDF, other cities' files byte-identical.

## Step 1 built, 2026-12-22 (map deployed hidden in `fa142d78`; addresses loaded 2026-12-23 02:20; committed in `01339eb`)
- **Done:** the four aliases in `khmelnytskyi/aliases.py`, with tests. No matcher change was needed.
- **Buildings:** 194 gained a підчерга (Михальчука 93, Кудрянки 54, Білаша 31, Параджанова 16); none lost or changed one.
  Coloured 13,322 -> 13,516; addressed grey 3,287 -> 3,094 (19.8% -> 18.6%), as estimated (one of the 194 is not in that count).
- **Seed:** streets 1,304 -> 1,302 (+1 Михальчука; the three list-only entries «Кудрянки», «Білаша Олександра», «Параджанова
  Сергія пров.» are now the OSM streets), house rows 30,843 -> 30,958. Places are unchanged; zones were remade.
- **Two things that look odd in search:** «вулиця Короленка» and «…Михальчука» are both listed, each with the list's houses (ten
  buildings still say Короленка in OSM). «вулиця Кудрянки» is now found only as «провулок Кудрянки», and «Білаша Олександра»
  only as «Білаша».
- **Live SQL:** `data/seed/khmelnytskyi_update.sql` **replaces `khmelnytskyi_part2.sql`; do not load part 2.** It deletes 3
  streets, adds 1 street and 17,366 house rows (194 with a point). No house row loaded by part 1 changes. About **52,100 writes**.
  Proven locally: old part 1 + this file = the new full seed row by row, other cities' 72,409 house rows unchanged.
  Rollback file `khmelnytskyi_update_rollback.sql` proven the same way.
- **Checked:** 262 Python and 916 JS tests, type check, web build; 50 random newly coloured buildings agree with the PDF's
  text; Lviv, Вінниця and Полтава files byte-identical. Івано-Франківськ files differ because of the villages work done in the
  same folder ([frankivsk-villages-plan.md](frankivsk-villages-plan.md)). **Not checked:** the live database, the app's screens.

**LOADED 2026-12-23 02:20 Kyiv, do not load it again.** `khmelnytskyi_update.sql` (SHA-256 starts with `7afc8396`), by the app's one-time task
`khmelnytskyi-update-load`, approved by the user on 2026-12-22 at 08:30 Kyiv. 89 queries, 52,102 writes, no errors.

| City | Houses before | Houses after | Streets before | Streets after |
|---|---|---|---|---|
| khmelnytskyi | 13,592 | 30,958 | 1,304 | 1,302 |
| ivano-frankivsk | 25,458 | 25,458 | 1,174 | 1,174 |
| lviv | 27,816 | 27,816 | 1,316 | 1,316 |
| poltava | 9,274 | 9,274 | 707 | 707 |
| vinnytsia | 10,806 | 10,806 | 387 | 387 |

Database before the load: bookmark `0000080a-00000004-0000514a-3a612c7c92b14f477354a6cc5bea2d59`. Restoring it would also undo every other
change made since, in all cities. No deploy was made. Only counts were compared, and search in the app was not tried.

### To go live, as planned on 2026-12-22 (steps 1 and 2 are DONE, do not repeat them)
1. Note the restore point, then check the loaded rows: 13,592 houses and 1,304 streets expected.

       npx wrangler d1 time-travel info svitlomap
       npx wrangler d1 execute svitlomap --remote --command="SELECT (SELECT COUNT(*) FROM houses WHERE city='khmelnytskyi') h, (SELECT COUNT(*) FROM streets WHERE city='khmelnytskyi') s"

2. Load once, then repeat the count: 30,958 and 1,302 expected.

       npx wrangler d1 execute svitlomap --remote --file=../../data/seed/khmelnytskyi_update.sql

3. Deploy, from the project root and then `apps/worker`:

       npm run build -w @svitlomap/web
       npx wrangler deploy

**The build also carries the Івано-Франківськ villages data** in `data/out/`, so load its two files first
([frankivsk-villages-plan.md](frankivsk-villages-plan.md), about 2,300 writes; both loads fit in one day), and do not deploy
while that work is unfinished.

**Rollback:** `npx wrangler rollback 3c3247b0-8979-4bb6-940d-127f5a23a6d0`; then, only if the rows must go too,
`npx wrangler d1 execute svitlomap --remote --file=../../data/seed/khmelnytskyi_update_rollback.sql` (about 52,100 writes).
