# Plan: Вінниця outages by address, from VOE (DEPLOYED 2026-12-26 21:09, BLOCKED: VOE answers 403 to the live Worker)

**Problem.** The app only knows the schedule by підчерга (Світлобот). Emergencies, emergency limits and repairs are not in
it: on 2026-12-26 at 20:20 VOE listed 11 emergency outages begun that day while the app showed none.

**Goal.** Show them apart from the schedule: a red dot on the house, and a note in the house card, the search result and «Мої місця».

## The source
- `https://voe.com.ua/disconnection/emergency/<year>/<month>/<district>` and `.../planned/...`. The last number is the **district**, not the day:
  23 is the city («Вінницькі МЕМ»), 25 «Замостянський р-н» (Стрижавка and the city's edge). The month is the one an outage starts in. Long lists have `?page=1`.
- `robots.txt` allows them; no bot check. A throwaway Worker on Cloudflare got 200 and full tables (2026-12-26). `disconnection.voe.com.ua` has a bot check: not used.
- **The deployed Worker gets HTTP 403** (queue runs of 21:15 and 21:25), while the test Worker (Vienna) still got 200 at 21:18. Cause not proven.
- Quirks: «ї» is printed as «і»; first names are shortened («В.Порика»); some lanes have no type («* 1-й …»); a notice often stays after its promised time.

## How it works
1. The Вінниця cron (`5-59/10`) queues `{ job: "voe-outages" }` on the pushes queue, for a run of its own (`src/jobs.ts`).
2. `src/voe/`: `client.ts` reads the lists, `parse.ts` the tables, `addresses.ts` the address text, `street-match.ts` finds our street,
   `outages-job.ts` ties them together. Any failed list or unknown page keeps the old copy.
3. Table `city_outages` (migration `0009`), one row. The same rows are not matched again (`source_hash`).
4. `GET /api/outages?city=vinnytsia`. The app asks every 5 minutes and drops an answer over an hour old.

## Rules (`packages/shared/src/outage-notices.ts`)
- An emergency goes 3 hours after its promised time, or 24 hours after its start if none was promised. Planned works show from 72 hours before, until their end.
- Planned works VOE has not confirmed say «(ще не підтверджено)».
- An uncertain street is left out: a wrong one would show a false outage.

## Limits
- Only houses in our database can be shown, about 75% of the city's addressed buildings; a house known without its підчерга is not in it.
- Map colours and the status line still follow the schedule. No pushes for these outages.

## Checked
1,152 tests, types, web build; the job in local workerd against the real pages; the app at 375 px. **Not checked:** a real phone, CPU on Cloudflare.

## Deploy (needs a separate yes), in `apps/worker`
1. `npx wrangler d1 execute svitlomap --remote --file=migrations/0009_city_outages.sql` (only adds a table)
2. Built map data must equal the live files (`data/out/vinnytsia` from the main folder). Then `npx wrangler deploy`.
3. After the next `:x5` minute: `/api/outages?city=vinnytsia`, the log line «voe outages: …», CPU of the queue run.

**Rollback:** `npx wrangler rollback efa5be31-0201-42cd-aa28-e486027aaa52`. The table can stay.

## Later
Pushes for a saved address; houses that are grey; other cities, if their companies publish such lists.
