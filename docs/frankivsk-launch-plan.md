# Івано-Франківськ launch plan (draft 2026-12-21, waiting for approval)

Add Івано-Франківськ as the third city, the way Вінниця was added. The address import is built (8.2% of addressed
buildings grey, under the 25% launch bar). Findings: [data-sources.md](data-sources.md).

## Checked before planning (2026-12-21)
- **Hours:** Svitlobot and the company's own feed (`be-svitlo.oe.if.ua`) gave the same hours for 22.12 on all 12
  subqueues. One day only.
- **App:** the database, API, alerts and picker already work by city, so **no migration is needed**.
- **Villages** (all counts inside their OSM boundaries; four of the five reach past the area downloaded so far, so
  their outline counts will grow):

| Village | Outlines | With an address | Houses in the PDF by subqueue |
|---|---|---|---|
| Крихівці | 2,178 | 171 | 6.2: 2,122; 5.1: 172; 2.2: 88; others 8 |
| Вовчинець | 2,481 | 111 | 5.2: 766; 2.2: 711; others 28 |
| Микитинці | 1,853 | 72 | 5.2: 709; 6.2: 272; 4.1: 150 |
| Угорники | 1,369 | 18 | 5.2: 705; 4.1: 691; 6.2: 476; 2.1: 148 |
| Хриплин | 931 | 23 | 6.2: 638; 5.2: 5 |

  Оброшине's rule (one subqueue for the whole village) does not fit, and matching by address would leave them
  almost fully grey.

## Decisions for the user
| # | Question | Recommendation |
|---|---|---|
| 1 | Villages | Address search from day one; colour them in step 7, after the city is live |
| 2 | Hours | Svitlobot, as for Вінниця, with the company's feed as a backup when Svitlobot fails |
| 3 | Link and id | `svitlomap.online/frankivsk` |

## Steps
1. **Shared import code.** Move what `frankivsk/` borrows from `vinnytsia/` (`address_of`, seed, report parts) to
   `common/`, with the city as a parameter. Вінниця's output must stay byte for byte the same.
2. **Address seed and search.** `data/seed/frankivsk_addresses.sql` and `streets.json`; street ids 400000001-499999999
   (Lviv ends at 268435455, Вінниця has 300000001-399999999). Village streets as «Садова (Угорники)». Renamed streets
   must be found by both names: «Дмитра Павличка» and «Реміснича».
3. **Places and zones.** Widen the OSM download to the villages, fetch Overture places, add `--city frankivsk` to
   `places/run.py` and `zones/run.py`.
4. **Hours job.** Make the Вінниця job work for any Svitlobot city; a third cron, `8-59/10 * * * *`; the failure email
   names the city. Backup: `be-svitlo.oe.if.ua`, 12 requests, only when Svitlobot fails.
5. **App, hidden** (`live: false`). `cities.ts`, `city-texts.ts`, `about-cities.ts` with the Світлобот and
   Прикарпаттяобленерго credits, `build-data.mjs`. Tests, types, build, browser check with `?testcity=1` at 375 px;
   Lviv and Вінниця unchanged.
6. **Launch**, each part on the user's go: deploy hidden; load the two seeds; check hours, CPU and whether the backup
   feed answers a Worker; then `live: true`, page title, descriptions, share picture and README with three cities.
7. **Villages in colour, afterwards.** A building takes the subqueue of its nearest named road when the PDF gives that
   street only one (Стрижавка's rule); other buildings stay grey. First measure it on the 395 village buildings that do have
   an address; used only if at least 95% agree.

## Limits and risks
- **CPU:** a third scheduled run every 10 min. It is a run of its own, so the others do not get heavier.
- **Database:** about 18,300 houses plus streets and places; at Вінниця's ratio about 60,000 of the 100,000 free
  daily writes (an estimate). Load on a day without other seeds.
- **Where to run it:** deploying needs `data/out/` for all cities, which is on the user's computer, not in git. The
  import can be run there again: `fetch.py`, then `run.py`.
- **Terms:** no permission from Прикарпаттяобленерго to reuse its data has been looked for or asked. Same position as LOE.
- **New PDF from 1 April 2027:** the import must be repeated then.

## Going back
Set `live: false` again, or roll back to the hidden version from step 6. Seeds touch only rows with `city = 'frankivsk'`
(places: only its box), so Lviv and Вінниця are not affected.

## Not in this plan
Colouring the 1,930 city buildings that have a number but no street, a Threads post, and real-phone checks.
