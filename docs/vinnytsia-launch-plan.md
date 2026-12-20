# Вінниця launch plan (approved and LIVE 2026-12-20)

User, 2026-12-20: «lets launch vinnytsia with what we have now and add adresses later». This waives the
launch bar (≤25% grey): **58.7% of Вінниця's addressed buildings will be grey** at launch (Lviv 21.5%),
mostly private houses on streets missing from VOE's list.

## Checked before planning (2026-12-20)
- Code is ready on `ux-fixes` (`5c81522`), hidden by `live: false` in `packages/shared/src/cities.ts`.
  791 JS tests and the type check pass.
- Live: version `93958b4e`, migration `0004_city.sql` not applied, no Вінниця data.
- Svitlobot's Вінниця file 1.1 was updated today at 12:49 and has real outages this week.

## What people will notice
- A city picker and a «Вінниця» / «Львів» chip on the map; `svitlomap.online/vinnytsia` works.
- **Lviv users too:** on the next open most are asked once «Дозволите визначити місто?», since no city
  is saved on their phones yet (the start flow agreed for feature 2).
- A grey house: the popup says its підчерга is unknown, reports still work, and an address that is not in
  the list can be saved with a підчерга picked by hand.

## Steps
1. **Text and switch** (one commit)
   - `cities.ts`: Вінниця `live: true`; its comment; `packages/shared/test/cities.test.ts` and any other
     test that expects only Lviv.
   - `apps/web/index.html`: title «SvitloMap — де зарядитись у Львові та Вінниці», the same two cities in
     both descriptions.
   - `scripts/share-picture/page.mjs`: «Мапа світла у Львові та Вінниці: …», then redraw `share.png`.
   - `about-cities.ts`, Вінниця only, new line: «Понад половина будинків поки сірі: їхньої підчерги немає
     у відкритому списку. Свою можна обрати вручну, додавши адресу.»
   - `README.md`: name Вінниця and its sources (Світлобот CC BY 4.0, Вінницяобленерго).
2. **Check locally:** all JS and Python tests, type check, build; Browser pane at 375 px: first open,
   picker, `/vinnytsia`, a grey house, an address picked by hand, half-hour cells, «Де зарядитись»,
   Lviv unchanged.
3. **Commit** on `ux-fixes`, in three commits: the uncommitted README / control sample / address spec work
   from earlier; the hidden state's docs; the launch change.
4. **Live, hidden first** (from the commit before the launch change, in a clean worktree with `data/out`)
   - Note the D1 Time Travel bookmark, as the way back for the database.
   - Right after a Lviv run (every 10 min): migration `0004` `--remote`, then deploy at once. Between the
     two, the old version cannot save Lviv's schedule, so the gap must stay under 10 minutes.
   - Load `vinnytsia_addresses.sql` and `vinnytsia_places.sql` `--remote`: 10,951 rows, an estimated 35,000
     of the 100,000 free daily writes. They touch no Lviv rows.
   - Check: Lviv's schedule keeps refreshing, the Вінниця job stores today, its CPU, an address search,
     and the map with `?testcity=1`.
5. **Launch:** deploy the launch commit. Check live files, `/vinnytsia`, both schedules, preview tags.
6. **Docs:** handoff, parity table, decisions, this file.

## Going back
- Hide Вінниця again: roll back to step 4's hidden version. Lviv is not affected.
- **Never roll back to `93958b4e` or older after migration `0004`:** those versions cannot save schedules
  with the new table. Going that far back also needs the database restored to the bookmark.

## Adding addresses later
Put the new data in, re-run the Вінниця import (addresses, places, zones), load its two seeds `--remote`,
build, deploy. Each seed replaces only Вінниця's rows, so Lviv is never touched. Format:
[vinnytsia-address-data-spec.md](vinnytsia-address-data-spec.md).

## Not in this plan
Pushing to GitHub, a Threads post, and real-phone checks (those need the user's phone).

Built in the main session (Opus 5.5), no subagents: the steps are few and depend on each other.

## Result (2026-12-20)
- **Commits:** `5caaa17` (earlier leftovers), `be2364c` (plan, deployed hidden), `904a4e2` (launch).
- **Tests:** 791 JS and 140 Python tests, type check and build pass.
- **Hidden:** version `10174a60-aeb2-417b-ab91-ac2950a93fa6`, built from `be2364c` checked out in the main folder
  (a worktree would share `node_modules` links to the main folder's packages). Migration to deploy: about 30 s.
- **Restore point before `0004`** (Time Travel keeps a limited number of days):
  `000003d0-00000000-00005147-133e1691ce8ce70661a03366a58d51d2`.
- **Seeds:** 9,844 house rows, 367 streets, 740 places; 32,119 rows written. Lviv's 27,805 house rows unchanged.
- **First runs:** Lviv 14:10 on the new version OK (11 ms CPU). The new Вінниця trigger skipped 14:05 (Cloudflare
  had not picked it up yet) and ran at 14:15: today stored.
- **Launch:** version `84f4e13d-b841-42aa-82b1-6921e8245aa0`. `sw.js`, main JS and CSS, `share.png` and both data
  manifests match the build; both schedules answer; title and preview tags name both cities.
- **Seen in the Browser pane at 375 px, local:** first-open question, picker, `/vinnytsia`, 4.1 turning from
  orange to red at 14:00, half-hour period 05:30-06:00 in the address text, saved address card, places nearby,
  unknown street → підчерга by hand, the new «Про застосунок» line. Live: question, `/vinnytsia`, coloured map.
- **After-launch runs:** both OK, Lviv 13 ms CPU (14:20) and Вінниця 10 ms (14:25), within the usual 8-24 ms.
- **Not checked:** a real phone, a push for a Вінниця address on a device, tapping a grey house, tomorrow's
  hours (Svitlobot had not published them), the update from the old version.
