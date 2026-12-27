# Plan: Вінниця outages by address, from VOE (app side LIVE 2026-12-26 21:09; fetcher BUILT, not live)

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
1. **The fetcher**, `scripts/outages/`: `npm run outages` (once) or `npm run outages -- --loop` (every 10 minutes) on any machine with Node 24 that VOE
   answers. It reads the lists (`src/voe/client.ts`, `parse.ts`) and sends the rows to `POST /api/outages`. It stops for good on 401, 403 or 429 from VOE.
   It sends Node's default client name, not the app's (user, 2026-12-26), and never a browser's.
2. The Worker checks the key (secret `OUTAGES_KEY`, on the fetcher's side `scripts/outages/.env`, gitignored) and the rows (`voe/validate.ts`),
   then matches them (`addresses.ts`, `street-match.ts`, `outages-job.ts`). It no longer asks VOE itself.
3. Table `city_outages` (migration `0009`, loaded), one row. The same rows are not matched again (`source_hash`).
4. `GET /api/outages?city=vinnytsia`. The app asks every 5 minutes and drops an answer over an hour old.

## Rules (`packages/shared/src/outage-notices.ts`)
- An emergency goes 3 hours after its promised time, or 24 hours after its start if none was promised. Planned works show from 72 hours before, until their end.
- Planned works VOE has not confirmed say «(ще не підтверджено)».
- An uncertain street is left out: a wrong one would show a false outage.

## Limits
- Only houses in our database can be shown, about 75% of the city's addressed buildings; a house known without its підчерга is not in it.
- Map colours and the status line still follow the schedule. No pushes for these outages.

## Checked
1,154 tests, types; the fetcher against the real pages and the app in local workerd; the app at 375 px. **Not checked:** a real phone, CPU of the POST on Cloudflare.

## Where the fetcher runs: still open
- **GitHub Actions: no.** Its runner got `emergency/2026/12/23: HTTP 403` (run 52000147459, 2026-12-26); the workflow is deleted. The live Worker got the same.
- **A home connection: yes** (this PC, 200 every time). So: an always-on device at home, or the user's own Android phone (Termux; not tried).
- The user does not want it on the PC for good (only until the phone), nor a paid server. No proxies, rotating addresses or browser disguise.

## Deploy of the fetcher's side: done 2026-12-26 22:26, version `cca077d7-b376-46b1-87a6-988c6d8c6da6`
`OUTAGES_KEY` is set, the web app and Worker are live, and one round was sent from the user's PC: 17 open notices, 4 with houses on the map
(all planned, 28-29 December), 112 houses. The app hides the lists an hour after the last round, so a fetcher must keep running.
The user expects a phone in about a week. Until then (user's yes, 2026-12-26) the PC runs the hidden Windows task «Vinnytsia outages» (starts at sign-in, runs `scripts/outages/pc-task.cmd` in the worktree, log `scripts/outages/fetch.log`).
It stops when VOE refuses, until the next sign-in. Do not delete the worktree while it runs. Remove the task once the phone works, in PowerShell:
`Stop-ScheduledTask "Vinnytsia outages"; Unregister-ScheduledTask "Vinnytsia outages" -Confirm:$false`, then check that no `fetch.ts --loop` process is left.

**Why 112 of 1732 houses:** about 1450 are one notice for all of Стрижавка (29 December), whose 46 streets are in our database with no houses.
The rest are city streets we lack (Могильчака, Нагірна, 1-й and 4-й Нечая lanes, Грохольських) and single houses. Other villages are not counted.

**Rollback:** `npx wrangler rollback efa5be31-0201-42cd-aa28-e486027aaa52`. The table can stay.

## Later
The fetcher on an always-on device (an old Android phone, a Raspberry Pi), with an email when it goes quiet; Pushes for a saved address; houses that are grey; other cities, if their companies publish such lists.
