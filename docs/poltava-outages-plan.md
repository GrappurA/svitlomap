# Plan: Полтава's outages by house, read by the laptop

**LIVE since 2026-12-28 11:50** (user's yes): Worker version `9903da82-2c64-4444-8cf6-0e2b418d8608` = `5e28623`, new `fetch.mjs` on the laptop. First round: 12 open, 170 houses on the map.
**Полтава stays hidden until 75% of its addressed buildings are coloured** (user, again on 2026-12-28).

## Source
- `POST https://www.poe.pl.ua/customs/disconnection-gavapi.php`, `disconngav={"filialid": "23", "date_in": "28-12-2026"}`. 23 = the city's branch. `robots.txt` allows it (rechecked 2026-12-28).
- It answers the home connection only: the deployed Worker timed out in all 50 tries (26-27.12). So the same fetcher that reads VOE reads it.
- The answer is JSON: per outage a start, an end, settlements with streets and houses, and a kind. Only outages that run now are listed; other dates give nothing.
- Kinds seen: «Аварійна перерва», «Планова перерва», «Застосування графіків обмеження споживачів (ГАВ)».
- Tonight the city's list is empty, while Кременчук's (15) had a row for the same request, so the empty answer is real.

## Rules
- One request each round (10 minutes). A 401, 403 or 429 stops Полтава only; Вінниця goes on, and the other way round.
- Exact data only: a street must match one of ours for certain, a house by its number. «3G» (Latin letter), «42-44», flats («пр.272») are left out.
- An answer that is not the known form is a failure: the old copy stays, and the app hides it after an hour. Unknown kinds and ГПВ rows are left out.
- Old rows come back now and then (seen with 23.12): dropped by their end time, as for the other cities.

## Steps
1. `apps/worker/src/poe/`: `client.ts` (request), `parse.ts` (rows), `names.ts` (street names), `job.ts` (match and store), `validate.ts`.
   Reuse `outages/place-rows.ts`, the table `city_outages` (no migration) and the key `OUTAGES_KEY`.
2. `POST /api/outages?city=poltava`; without `city` it stays Вінниця, so the running fetchers keep working.
3. App: add Полтава to `OUTAGE_CITIES` and `OUTAGE_SOURCES`. The popups and the map marks need nothing else.
4. Fetcher: both cities in one round, each on its own; the log names the city.
5. Tests with the real rows of 23, 26 and 27.12; a check of our street names against the company's own list (1,045 streets).
6. **After the user's yes:** deploy the Worker from `claude/gav-warning-da8dce`, then copy the new `fetch.mjs` to the laptop and restart its task. In this order: the old Worker answers Полтава's rows with 400.

Built inline by Opus, no subagents: a small change along a known path.

## Built 2026-12-28 (steps 1-5)
- In `.claude/worktrees/gav-warning-da8dce`, on top of the live `f776c01`. The laptop's scripts (`scripts/outages/laptop/`) moved there too, from the worktree `vinnytsia-outages`.
- 1,270 tests and the type check pass. A real read from the main PC: Вінниця 34 rows, Полтава 0 (its list was empty).
- **Street names:** 505 of our 542 streets in the city match the company's own list. Left out as not certain: bare surnames («Гребінки», «Балацького», «Верховинця») and streets the company does not list.
- Полтава's rows are sent as `streetRows`, not `rows`: an older Worker would take an empty `rows` for Вінниця's list and wipe it. Now it answers 400.
- Shared with the other cities now: `outages/settlement-finders.ts` (from Хмельницький's code) and `outages/store-sent-rows.ts` (from Вінниця's). Same behaviour, their tests pass.
- **Tested on real outages, 2026-12-28 about 11:40** (main PC, database in memory from `data/seed/poltava_addresses.sql`, nothing sent): 12 running outages, 11 planned and 1 emergency, all read.
  **170 of 1,577 listed houses got a place (11%).** No number format was missed. By unique house (1,391): 145 placed, 340 on our streets but without a map position, 578 not in our data,
  328 on streets we do not match (mostly small lanes; also «вул.`Енеїди`», «просп. Першотравневий», «Вавілова»). In the whole seed 4,508 of 9,274 houses have no position.
  Next idea, not planned: find those positions, as was done for Lviv.

## Limits
- Planned works show only once they start: the list has no future rows.
- Villages under the district's branch (31) are not read: that list was empty on every check, so its form and any repeated village names are unknown.
- A house the company lists but we have no position for is not shown.

## Rollback
Copy the old `fetch.mjs` back (kept on the laptop as `fetch.before-poltava.mjs`); `npx wrangler rollback 735f4d63-7c2d-4b9e-98bc-969186518cfc` in `apps/worker`.
