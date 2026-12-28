# Session handoff

## Spare laptop as the fetcher, 2026-12-28 (LIVE: the laptop is the only fetcher)
[spare-laptop-plan.md](spare-laptop-plan.md): the Вінниця fetcher as one file on the laptop's current Windows, no Debian. SSH: the user runs one script, Claude does the rest from the main PC. The laptop's scripts: worktree `gav-warning-da8dce`, `scripts/outages/laptop/`.
SSH works and the task «Svitlo fetcher» runs on the laptop (how to connect: the plan). The restart test passed; «Vinnytsia outages» on the main PC is disabled and stopped (the spare).
**Полтава by house is LIVE, 2026-12-28 11:50:** [poltava-outages-plan.md](poltava-outages-plan.md). **Live Worker version `9903da82-2c64-4444-8cf6-0e2b418d8608`** = `5e28623` on `claude/gav-warning-da8dce` (local commit, not pushed, not merged into `ux-fixes`). **Any later deploy must start from that branch.** The laptop runs the new `fetch.mjs` for both cities.
**Полтава stays hidden until 75% of its addressed buildings are coloured** (user; 73.7% on 2026-12-27). **Rollback:** the end of the plan.
The Worker `outage-source-check` is deleted. The laptop is a new machine, not the app's saved SSH connection «home pc».
**Next:** push and merge on the user's yes; more Полтава house positions (only 11% of the listed houses had one).

## Hidden outages logs reviewed, 2026-12-27 21:45, final (docs only, not committed)
Result: the top of [hidden-outages-found.md](hidden-outages-found.md). Львів and Хмельницький are covered by today's live version. **Gap: Полтава (hidden city)** has real
outages by house that the app does not show; its site answers this PC but never the Worker. Proposed, not approved: add it to the Вінниця fetcher.
The Worker `outage-source-check` was deleted on 2026-12-28.

## Full-screen update screen, 2026-12-27 (LIVE, newest, read first)
**Live: Worker version `735f4d63-7c2d-4b9e-98bc-969186518cfc`** = `f776c01` (the screen, `712e53a`, first live as `340aea6a-138b-4f43-b8df-f6a0addd8d89`, plus the small second update) on `claude/gav-warning-da8dce`, merged into `ux-fixes`: [update-screen-plan.md](update-screen-plan.md). No server, database or map data change.
**Any later deploy must start from `claude/gav-warning-da8dce`**, after `npx wrangler deployments list` shows this version. **Rollback**, in `apps/worker`: `npx wrangler rollback 340aea6a-138b-4f43-b8df-f6a0addd8d89` (keeps the screen) or `7c222a4b-153f-47ed-80f0-2438285d6a7f` (before it).
The second update removes Вінниця's outdated grey-buildings line. **Next:** the user taps «Оновити застосунок» once more and says how the screen looks on the phone.

## Two questions in the place popup, 2026-12-27 (LIVE)
**Was live: Worker version `7c222a4b-153f-47ed-80f0-2438285d6a7f`** = `90fca80` on `claude/gav-warning-da8dce`, merged into `ux-fixes`: [place-zones-plan.md](place-zones-plan.md). No server, database or map data change.
**Any later deploy must start from `claude/gav-warning-da8dce`**, after `npx wrangler deployments list` shows this version. **Rollback**, in `apps/worker`: `npx wrangler rollback 85e2efc2-d8bc-4904-9c19-94b6cc2d0c83`.
Not checked: a real phone. **Next:** the user tries it on a phone.

## Yellow spinner for updates, 2026-12-27 (LIVE)
**Was live: Worker version `85e2efc2-d8bc-4904-9c19-94b6cc2d0c83`** = `311837e` on `claude/gav-warning-da8dce`: the spinner (`8502bf8`) plus all of `claude/full-places-e0e93e`.
**Any later deploy must start from `claude/gav-warning-da8dce`.** Two sessions deployed on the same day: run `npx wrangler deployments list` right before every deploy.
**Rollback**, in `apps/worker`: `npx wrangler rollback f30febe4-13ac-4112-83a4-8d12e35a771b` (keeps full places). App code only. Details: the end of [update-button-plan.md](update-button-plan.md).
Both the spinner and full places are merged into `ux-fixes`. Pushed to GitHub: `ux-fixes` and `claude/full-places-e0e93e`; the live `claude/gav-warning-da8dce` has newer local commits that are not pushed. Not checked: a real phone.

## Full places, 2026-12-27 (LIVE, read second)
[full-places-plan.md](full-places-plan.md): one small «немає місць» button on charging places, built on the socket reports. One report is enough, lasts 45 minutes, lowers the place in «Де зарядитись».
Google Maps crowd data was ruled out (no API field, terms).
**Was live: Worker version `f30febe4-13ac-4112-83a4-8d12e35a771b`** = `a7c93e6` on `claude/full-places-e0e93e` (worktree `.claude/worktrees/full-places-e0e93e`), which holds everything live before it.
**Any later deploy must include this branch.** No migration; all 5 cities' map files equal the live ones. 1,240 tests and the type check pass.
**Rollback**, in `apps/worker`: `npx wrangler rollback 921f810b-cedf-479a-8a12-9b38d4d8b336`.
Checked live: the `crowds` list in `/api/reports`, the new report type is accepted by the parser, the button in a Lviv popup at 375 px. No test report was sent to the live site.
Not checked: a real phone, a real report on the live site.
Merged into `ux-fixes` and pushed on 2026-12-27. A new worktree needs `npm ci`, or it silently uses the main folder's `packages/shared`.
**Next:** the user tries it on a phone.

## Lviv outages by house, Хмельницький public, backup, 2026-12-27 (older than the section above)
**Was live: Worker version `921f810b-cedf-479a-8a12-9b38d4d8b336`** (about 11:05) = `fde1a56` on `claude/gav-warning-da8dce`. Two deploys on the user's word:
1. `bafd4800-a77c-4799-b3f9-c7d207ccc7e6` (`58297c0`): Lviv outages by house. A real emergency outage was in `/api/outages?city=lviv` right after it.
2. `921f810b`: **Хмельницький is public** (81.4% of addressed buildings coloured). **Полтава stays hidden until it passes 75%** (user, 2026-12-27); now 73.7%, about 90 more buildings needed.
**Rollback**, in `apps/worker`: `npx wrangler rollback bafd4800-a77c-4799-b3f9-c7d207ccc7e6` hides Хмельницький again; `bec1d61b-dd4b-46d7-964b-69b86522946a` also drops the Lviv outages.
No migration, map files unchanged. Not checked: a real phone, a real ГАВ banner (none was announced since the deploy).
**Merged:** the live branch is now inside `ux-fixes`, with Чернівці (hidden, on hold). **Do not deploy `ux-fixes`:** its Чернівці rows are not in the live database.
Deploy small fixes from `claude/gav-warning-da8dce` (it holds `claude/full-places-e0e93e`), then merge them here. `ux-fixes`, `claude/gav-warning-da8dce` and `claude/vinnytsia-outages` are on GitHub; `main` there is still old.
`data/` (map files, seeds, rollbacks) is gitignored: it is only on this PC.
**Next:** Вінниця round 9 on a day with cuts in 4.1 and 4.2; read both hidden outages logs, then delete the Worker `outage-source-check`; the phone (the seller was asked, no answer yet);
«Понад половина будинків поки сірі» in Вінниця's «Про застосунок» is out of date (74.8% are coloured).

## Outages outside the schedule, 2026-12-27 (older than the section above)
**A and B are LIVE as `bec1d61b-dd4b-46d7-964b-69b86522946a`** (2026-12-27 10:05): ГАВ banner in Львів and Полтава, Хмельницький outages by house. Branch
`claude/gav-warning-da8dce` (worktree `.claude/worktrees/gav-warning-da8dce`), which holds everything live before it. **Any later deploy must include this branch.**
**C, Львів outages by house: live since, see above.** Plan, limits, deploy and rollback: `docs/gav-warning-plan.md` in that worktree.
**Next:** delete the throwaway Worker `outage-source-check` (after 27.12).
A session is looking for a cheaper phone for the Вінниця fetcher; its result goes to `docs/phone-search.md`.

## Hidden outages check, 2026-12-26 (research and a rule only; nothing built, committed or deployed)
New rule in `CLAUDE.md`: every new city's plan must hold the check in [hidden-outages-check.md](hidden-outages-check.md). The five cities besides Вінниця were checked from this PC:
the app shows only the hourly schedule in all of them. Feeds by address: Хмельницький and Полтава work, Львів's is empty now, Івано-Франківськ's list is banned by `robots.txt`,
Чернівці not proven. **Real ones found in Львів, Полтава, Хмельницький: [hidden-outages-found.md](hidden-outages-found.md).**
**Running now:** a throwaway deployed Worker `outage-source-check` (every 30 min, stops after 50 runs; delete it after 27.12, command in that file) and `scripts/outage_watch/watch.py`
on this PC (24 h, `data/hidden-outages/log.jsonl`). The live app is untouched. The deployed Worker reads Львів, Хмельницький and all three Telegram channels; Полтава's site times out.
**Next:** read both logs on 27.12, delete the Worker, then a plan for the user's approval.

## Вінниця outages by address, 2026-12-26 (LIVE; the PC feeds it until the phone arrives)
**Now live: Worker version `cca077d7-b376-46b1-87a6-988c6d8c6da6`** = `7d93392` on `claude/vinnytsia-outages` (worktree `.claude/worktrees/vinnytsia-outages`; GitHub has it up to `46ca92c`),
same map data. Migration `0009` is loaded: do not load it again. **Any later deploy must include this branch.** Secret `OUTAGES_KEY` is set.
VOE refuses the live Worker and GitHub's runners (HTTP 403) but answers this PC, so `npm run outages` there reads the lists and sends them to `POST /api/outages`.
One round was sent by hand at 22:26: 4 planned works, 112 houses. The app hides them an hour after the last round. **Next:** the user gets an Android phone in about a week
(Termux; not tried yet); until then the PC runs the hidden Windows task «Vinnytsia outages» (starts at sign-in, runs `scripts/outages/pc-task.cmd` in the worktree, log `scripts/outages/fetch.log`), so **do not delete that worktree**. No proxies or disguise. Uncommitted there: the plan doc, `pc-task.cmd`, `.gitignore`.
Plan, coverage and limits: `docs/vinnytsia-outages-plan.md` there. Rollback: `npx wrangler rollback efa5be31-0201-42cd-aa28-e486027aaa52` in `apps/worker`.

## Вінниця rounds 1-8, 2026-12-26 (LIVE; not committed, not pushed)
**Was live: Worker version `efa5be31-0201-42cd-aa28-e486027aaa52`** = the code of `claude/unpublished-hours` (`6d22bf1`, unchanged) with new Вінниця data. **Coloured 72.1% -> 74.8%,** 81 buildings corrected (79 of them 6.1 -> 1.1).
Database: `vinnytsia_update.sql` loaded, 2,012 rows written; all 613 streets and 16,766 house rows equal the new seed; other cities' counts unchanged.
Checked live: every city's data files, 43 addresses, the map at phone width. Not checked: a real phone.
**Rollback, in `apps/worker`:** `npx wrangler rollback b7143696-204a-406a-b2a3-52d86fca6461`, then
`npx wrangler d1 execute svitlomap --remote --file=../../data/vinnytsia-rounds-1-8/seed/vinnytsia_update_rollback.sql`.
Files: `data/vinnytsia-rounds-1-8/` (this build), `data/vinnytsia-rounds-1-5/` (the one before); `data/out/`, `data/seed/`, `data/vinnytsia/` hold the live one.
**Before any later deploy, copy this folder's `data/out/vinnytsia/` into the folder you deploy from** (the worktrees hold an old Вінниця), and use code that includes `claude/unpublished-hours`.
**Next:** `docs/grey-houses/vinnytsia-round9/day-41-42.csv` (2,307) on the first day with cuts in 4.1 and 4.2, with `voe_results.csv` renamed to `voe_results_round8.csv` first. 80% needs about 1,080 more buildings.
Commit and push only on the user's yes.

## Вінниця rounds 1-5, 2026-12-25 (replaced by rounds 1-8, see above; committed on `ux-fixes`, not pushed)
**Was live: Worker version `b7143696-204a-406a-b2a3-52d86fca6461`** = the code of `claude/unpublished-hours` (`6d22bf1`) with the new Вінниця data. **Coloured 45.9% -> 72.1%.**
**Before any later deploy, copy this folder's `data/out/vinnytsia/` into the folder you deploy from:** the worktrees `places-by-city` and `suspicious-cerf-d3f08c` still hold the
OLD Вінниця in `data/out/`, and a deploy from them would take the new map back while the database keeps the new rows. The code must include `claude/unpublished-hours`.
Database: `vinnytsia_update.sql` loaded, 16,734 rows written; all 599 streets and 16,216 house rows compared equal to the seed; other cities' counts unchanged.
Checked live: all data files, 40 random addresses, the map at 375 px. Not checked: a real phone.
**Rollback, in `apps/worker`:** `npx wrangler rollback ab93c438-c635-452d-9a18-de6ffbcbab4f`, then
`npx wrangler d1 execute svitlomap --remote --file=../../data/vinnytsia-rounds-1-5/seed/vinnytsia_update_rollback.sql`.
Files: `data/vinnytsia-rounds-1-5/` (this build), `data/vinnytsia-before-2026-12-25/` (the one before).
**The way to 80%** (step 1 done, not built): `check_answers.py` now knows 27 street spellings (`name_pairs.py`), so the next build gets 291 more buildings (about 73.5%).
Round 6 (285 rows, 2026-12-25) gave no підчерга, most cuts were cancelled: 187 houses to ask again, 94 not at VOE.
**Round 7 run 2026-12-25 16:33-21:55 (2,591 rows): only 23 new, all 1.1,** because the asked groups had no cuts that day; 2,568 left to ask. See «Result of round 7».
Claude does not launch the lookup script (it passes a bot check). Details: «Rounds 1-8» and «Lists for round 9» in [vinnytsia-more-answers-plan.md](vinnytsia-more-answers-plan.md).

## Honest hours, 2026-12-25 (LIVE, commit `6d22bf1`, not pushed)
[unpublished-hours-plan.md](unpublished-hours-plan.md), «Result». Branch `claude/unpublished-hours` in `.claude/worktrees/suspicious-cerf-d3f08c`, from the live
`7332af8`. Stricter than approved: zeros count only over a WHOLE stored schedule (Вінниця 21.12 had half of one). Went live as `ab93c438-c635-452d-9a18-de6ffbcbab4f`; now inside `b7143696`, see above.
**Any later deploy must include this branch.** **Proven live after midnight 26.12** (Вінниця, Івано-Франківськ: not published, no false «no outages»). **Next:** nothing to fix; still to see: the app text on a real phone and the first-hours push in the daytime. Rollback: `npx wrangler rollback 5e728e72-02ba-45c0-a4c0-9c52e9379a12` in `apps/worker`.

## Next steps, drafted 2026-12-25 13:35 (PROPOSED, nothing approved or built)
Checked live (read only): Івано-Франківськ and the hidden Хмельницький say «no outages» for 25.12 from files stamped 23.12, so that is not a published schedule.
Lviv has no schedule stored after 23.12. Вінниця and Полтава have hours stamped 25.12. The empty-schedule fix is already live (`af542ac5`, inside `5e728e72`); older notes below say «next: build».
1. **Honest hours: LIVE 2026-12-25, see above:** [unpublished-hours-plan.md](unpublished-hours-plan.md). An all-empty today counts as «no outages» only if a schedule
   for that day was already stored. On 14-25.12 zeros after midnight were wrong in Вінниця 5 times out of 5. Needs a push change too, see its step 4.
2. **Вінниця rounds 1-5: LIVE 2026-12-25, see the top.** Left: `grey-later.csv` on a day with cuts in 4.1, 4.2 or 6.1 (ceiling 81.4%).
3. **Івано-Франківськ, company first:** keep comparing until 3 more days with outages or 2027-01-08, then decide.
4. **Lviv coverage:** the user's hand answers in `docs/grey-houses/grey.csv`, or a letter asking LOE for the full list.
5. **Housekeeping:** bring the live branch and this folder's uncommitted work together; commit and push only on the user's yes.

## Івано-Франківськ hours comparison: reviewed 2026-12-25 (nothing changed, waits for the user's decision)
[frankivsk-official-hours-plan.md](frankivsk-official-hours-plan.md), «Review»: the feed was read in 436 of 437 runs; the company was first on 5 of 5 changes, by 10-20 minutes.
One difference is unexplained (22.12 16:06), and since 24.12 00:02 the feed answers only `[]`. Svitlobot's «no outages» for 24-25.12 is filled in at midnight, not published.
CPU was 16-28 ms in 3 quiet runs; a run with a change and pushes was not measured. **Advice:** keep comparing until 3 more days with outages, or 2027-01-08; users stay on Svitlobot. The comparison keeps running.
Before any switch: use `scheduleApprovedSince`, not `createdAt`, and treat `[]` as «ask Svitlobot».

## «Мої місця» by city, 2026-12-25 (LIVE, committed as `9a35420`, not pushed)
[places-by-city-plan.md](places-by-city-plan.md): saved addresses under city headings, the open city first.
**Went live as Worker version `5e728e72-02ba-45c0-a4c0-9c52e9379a12`** (replaced the same day, see «Honest hours»), branch `claude/places-by-city` (worktree `.claude/worktrees/places-by-city`), which holds the
street search and empty schedule fixes too. **Any later deploy must include this branch.** Rollback: `npx wrangler rollback af542ac5-ded6-4b6e-9229-3e202e081463` in `apps/worker`.
Not checked: a real phone.

## Lviv has no schedule from LOE, 2026-12-24 (not our fault; plan APPROVED)
LOE's today and tomorrow items are empty since 00:00 Kyiv (checked 10:11), so the alarm said `unparseable`. The reader works and retries every 10 minutes;
nothing was changed. Whether Lviv has outages today is unknown. **Next:** build [empty-schedule-plan.md](empty-schedule-plan.md)
(own email and app text for an empty page) in a new session, on a branch from `claude/street-search-fixes-2`, not from this folder.

## Чернівці is ON HOLD (user, 2026-12-23: «Skip Cherniv for now»)
Both app tasks (`chernivtsi-go-live-day-1`, `chernivtsi-load-day-2`) are PAUSED; nothing is loaded or deployed. This folder's uncommitted code holds Чернівці:
**do not deploy from it.** Order now: street search fix, then the Вінниця rows, Чернівці later. To resume: a new go-live date and a new check of the files.

## Street search by type, 2026-12-23 (BUILT with audit fixes 1-7 and 9, commit `1a2dfb8`, LIVE 2026-12-23, not pushed)
[street-search-plan.md](street-search-plan.md): see «Result of fixes 1-7 and 9» there. Branch `claude/street-search-fixes-2` (holds `7500644`); checks pass, live data files unchanged.
**Live as Worker version `83806e3e-716c-402c-a2d9-0ac9e42c7251`** (app code only, no database writes). Rollback: `npx wrangler rollback 9d1aa0a2-e123-4419-adff-30eedf5402bc` in `apps/worker`.
**Next:** the Вінниця rows. Any later deploy must include this branch, or the search fixes are lost. Not checked: a real phone.
Audit of similar mishaps done (same file, «Audit»). Fix 8 was left out by the user.

## Чернівці, 2026-12-23 (BUILT, ON HOLD, tasks paused; committed on `ux-fixes`, not pushed)
[chernivtsi-plan.md](chernivtsi-plan.md): 18,344 buildings coloured, 9.6% of addressed ones grey, 0 of 300 checked wrong. Groups 1-12 are stored as `1.1`-`6.2`
and shown as «Група N». Полтава and Чернівці share the trigger `4-59/5`. All tests, the type check and the app at 375 px pass locally.
**Next: day 1, after 02:00 Kyiv on 2026-12-24:** `chernivtsi_part1.sql` + `chernivtsi_places.sql`, then the deploy. **Day 2,** a day later: `chernivtsi_part2.sql`.
**Two app tasks do this:** `chernivtsi-go-live-day-1` (2026-12-24 02:20) and `chernivtsi-load-day-2` (2026-12-25 02:20). Do not load by hand before checking
their result, and until day 1 is done do not rebuild `apps/web/dist` or edit the Worker's or shared code (it would then not deploy). Commands, checksums of the tested files and rollback are in the plan.
**A deploy from this tree already carries Чернівці and the new trigger: load part 1 first.**
Not checked: a real phone, pushes, CPU with a sixth city.
**Older bug found, not fixed:** an open building card can stop the flight to another city (`popup-fit.ts`, see the plan).

## Lviv: the 1,036 missing positions, 2026-12-22 (LOADED 23:32, committed on `ux-fixes`, not pushed)
[lviv-positions-plan.md](lviv-positions-plan.md): `data/seed/lviv-positions/lviv_update.sql` filled 1,036 empty house positions and
search words of 11 streets (4,166 writes, no deploy): **do not load it again.** Live Lviv now equals `data/seed/addresses.sql` row by row. Made from the live rows by `scripts/import/addresses/export_live_gaps.py`,
tried both ways on a scratch D1. Rollback: `lviv_update_rollback.sql` in the same folder. Database before the load: bookmark
`000007b7-00000006-00005149-d3fa0e9e5d512d09d8a0fda611f60ec2`. Not checked: the app's screens. **Next:** commit.

## Вінниця: the rest of the VOE answers, 2026-12-23 (FIRST BATCH BUILT LOCALLY in `data/vinnytsia-more/`, replaced by rounds 1-5 above)
[vinnytsia-more-answers-plan.md](vinnytsia-more-answers-plan.md): the user's script has a підчерга for 4,826 more grey buildings (54.1% -> 30.7% at best).
**Do not import `voe_results.csv` as it is:** the script can silently take another street («2-й» -> «1-й провулок») or house (1 -> 10), and does not save which.
The live 956 answers have the same doubt. **2026-12-23 19:02:** the user's names check (`voeScript/voe_names.csv`) is running, 672 new addresses left: 3,117 of 4,859 new
answers match strictly, 1,064 do not; 34 of the 956 live ones do not. **Built:** 3,489 new houses, 29 live ones removed, grey 54.1% -> 37.2%; `data/out/` still has the old
Вінниця. **Next:** the list «Left before going live» in the plan;
the user runs round 2 with `docs/grey-houses/vinnytsia-round2/` (see «Round 2» there). Do not run Вінниця's `run.py` or copy the files into place before the Чернівці deploy of 2026-12-24 (it builds from `data/out/`).

## Lviv: answers from the user's LOE script, 2026-12-22 (LIVE since 18:23, committed, not pushed)
[loe-scraper-plan.md](loe-scraper-plan.md): 40 more Lviv buildings coloured (Юрія Руфа, Хмельницького), from the user's `results_clean.csv`
(42 of 43 rows; 35/2 left out). **Never import `voeScript/poweron/data/results.csv`:** 104 of its 151 "ok" rows are for another street.
**Live as Worker version `9d1aa0a2-e123-4419-adff-30eedf5402bc`** (only Lviv's map data changed). `data/seed/lviv-loe-answers/lviv_update.sql` is LOADED
(133 writes): **do not load it again.** Checked live: both streets' 264 rows, the map files, hours of all 5 cities. Not checked: a real phone.
Some requests for the new map files got a 404 in the first minute after the deploy; then 120 of 120 were fine.
Rollback: `npx wrangler rollback 65410320-73dd-40e7-8c9d-98fc6aaa5a7c` in `apps/worker`, then `lviv_update_rollback.sql` from the same folder.
Database before the load: bookmark `00000720-00000008-00005149-aadce2c3a8ada044d0c036d0e2382a4f` (restoring it also undoes everything written since).
**Next:** maybe link the two register street names for all buildings (9 more).

## Lviv and Івано-Франківськ: more coloured buildings, 2026-12-22 (LIVE since 14:36, committed as `664a614`, not pushed)
[lviv-frankivsk-coverage-plan.md](lviv-frankivsk-coverage-plan.md): A) about 250 Lviv buildings from streets LOE spells differently;
B) about 200 in Івано-Франківськ from the company's address form (`be-svitlo.oe.if.ua/schedule-by-search`, no bot check, sampled).
**Taken over at 13:05 by four fresh sessions** (the usage limit stopped the old ones; do not continue those): Lviv; Івано-Франківськ (its
form run had stopped at about 100 of 606 on an HTTP 400); building chats (`docs/telegram-groups.*`); lists of grey houses to check by
hand (`docs/grey-houses/`). All local only, nothing committed or live.
**13:20:** Lviv is done locally ([lviv-spellings-result.md](lviv-spellings-result.md)): 397 more buildings coloured, none lost or changed, grey 19.9% -> 18.7%,
update of about 2,416 writes not loaded. Lviv shortlist for the user's hand check: `docs/grey-houses/lviv-to-check.csv` (592) and `lviv-street-tests.csv`; all of it with building ids: `loe-all.csv` (import of the answers: [loe-answers-plan.md](loe-answers-plan.md), draft, waits for approval). Found: 306 grey buildings tagged Сокільники have an exact match in LOE's PDF and need no lookup; also 40 usable підчерги sit unused in `data/loe-saved`. Chats done (75 groups, no older block's chat confirmed). Grey lists done ([grey-houses/README.md](grey-houses/README.md)).
Івано-Франківськ is done locally ([frankivsk-form-result.md](frankivsk-form-result.md)): 68 more buildings, none lost or changed, grey 10.0% -> 9.0%, update of about 205
writes not loaded; the form did not know 502 of 606 addresses.
**Was live as Worker version `65410320-73dd-40e7-8c9d-98fc6aaa5a7c` until 18:23, with Полтава's new data (still hidden).** `ivano-frankivsk_update.sql`, `poltava_update.sql` and
`lviv_update.sql` are LOADED (205 + 2,702 + 1,638 writes): **do not load them again.** Live rows were compared with a rehearsal on a copy: equal. Live files match
the build, hours of all 5 cities answer 200, one new address per city answers. Not checked: a real phone.
Rollback: `npx wrangler rollback fd6e2460-6d94-4b71-bc51-bc04154b5a7d` in `apps/worker`, then the three `*_update_rollback.sql`. Database before the loads: bookmark
`000006b7-00000000-00005149-dea9bb8caf775492a911a981d29df8dc` (restoring it also undoes everything written since: alerts, reports).
**Found on the way (fixed 23:32, see the first section):** live Lviv lacked the map position of 1,036 houses, and search words of 11 streets, that `data/seed/addresses.sql` has (an older local import
never loaded). No підчерга differs. The Lviv seed was then not equal to the live rows; still compare with the live database before the next Lviv update.
**The user is checking LOE's site by hand and fills in `docs/grey-houses/grey.csv`** (5,578 addresses, copy of `loe-all.csv`): never overwrite it; import from it, not from `loe-all.csv`.

## Полтава: grey addresses from the company's form, 2026-12-22 (LIVE BUT HIDDEN since 14:36, committed)
[poltava-form-plan.md](poltava-form-plan.md): grey 39.7% -> 26.3% (goal of 25% not met); 869 addresses accepted, 993 answered
without a usable підчерга, 654 not in the form; no earlier colour changed. «Про застосунок» lost its «Близько 40% … сірі» line.
Files: `scripts/import/poltava/`, `about-cities.ts`, `hidden-city.test.ts`.
Loaded and deployed with Lviv and Івано-Франківськ, see the section above; do not load it again.

**Now live: `9d1aa0a2` (2026-12-22 18:23), see the first section. Before it: `65410320` (14:36). Before it: `fd6e2460-6d94-4b71-bc51-bc04154b5a7d` (2026-12-22 10:31): Івано-Франківськ is PUBLIC (`live: true`; page title, description, share
picture and README name it). Хмельницький and Полтава stay hidden. `ivano-frankivsk_villages.sql` and `ivano-frankivsk_places.sql` are LOADED
(5,052 writes; now 25,393 houses, 1,164 streets, 707 places): **do not load the villages file again.** Built in the worktree `.claude/worktrees/deploy-oeif`
with Полтава's old map and old «Про застосунок» text: its new data waits for the user. **Committed 2026-12-22 on `ux-fixes`, not pushed; a deploy from older code hides the city again, and one from here also carries Полтава's new map.**
Checked live as an ordinary user in the Browser pane; not on a real phone, nor a push or a return alert there. Rollback (hides the city): `npx wrangler rollback
fa142d78-4d4c-46ec-9018-4f70da459f7d` in `apps/worker`; the rows can stay. Database before the load: bookmark `00000642-00000008-00005149-0fc7e5383ac3450d135fa6dd657ee164`.**
**Before it: `fa142d78-4d4c-46ec-9018-4f70da459f7d` (2026-12-22 10:12): the Івано-Франківськ hours comparison, plus the new map data of
the hidden Івано-Франківськ (villages) and Хмельницький (194 buildings). Built in the worktree `.claude/worktrees/deploy-oeif` (`6525343` + the
comparison's uncommitted files) with Полтава's old map, since its form lookup was unfinished. `khmelnytskyi_update.sql` was loaded later, 2026-12-23 02:20,
so search in Хмельницький now matches the map. Live files match the build,
hours of all 5 cities answer 200. Rollback: `npx wrangler rollback 3c3247b0-8979-4bb6-940d-127f5a23a6d0` in `apps/worker`; `0008` can stay.**
**Before it: `3c3247b0` (2026-12-22 04:19, Івано-Франківськ, Хмельницький and Полтава hidden; rollback in [two-cities-plan.md](two-cities-plan.md)). Before it: `74326495` (only Івано-Франківськ hidden), `e3f4fcd8` (2026-12-21, more Вінниця addresses), see "Map speed" and "Release of F1-F5" below. The rest of this paragraph is history.** **Live since 2026-12-17: Worker version `5927bec2`, the code of commit `217ed04` on branch
`ux-fixes`, which holds all work so far (round 6, schedule alerts, small fixes, custom domain, update
button, UX round 7, review emails, performance, install guide, launch steps 1-4, push queue).
It is not pushed or merged: GitHub `main` stops at the zone fixes (`2a2b1cf`).** Older sections that say "uncommitted", "not merged"
or "not pushed" are history.

## Івано-Франківськ hours from the power company, 2026-12-22 (step 2 LIVE since 10:12, committed)
[frankivsk-official-hours-plan.md](frankivsk-official-hours-plan.md): the company's own feed, `be-svitlo.oe.if.ua`, matched Svitlobot in
all 12 підчерги for 22.12. Plan: test it from the Worker, compare for at least 3 days, then switch with Svitlobot as the backup.
Step 1 passed: the feed answered a Worker 3 times out of 3 (preview, not deployed). Step 2, the quiet comparison,
is live; users' hours are untouched. First run, 10:12: 12 of 12 the same for 22.12, 23.12 in neither source. Also seen: the council's site `mvk.if.ua` gives scripts a Cloudflare bot check, so it was not read.
**Next:** the app task `oeif-compare-review` reads the result on 2026-12-25 at 11:00 (read only); then the user decides on using both sources.

## Івано-Франківськ villages, 2026-12-22 (LIVE and public, addresses loaded, committed)
[frankivsk-villages-plan.md](frankivsk-villages-plan.md): Підлужжя was missing and is added (679 houses in search), 9 more buildings
coloured. User's rule: exact data only, no colouring by the village's commonest підчерга. The register + cadastre route was tried and
rejected as inexact. Files: `scripts/import/ivano_frankivsk/{config,run}.py`, `scripts/import/citylist/{settlements,test_city}.py`.
Nothing left to load.

## Three new cities, night of 2026-12-22 (LIVE BUT HIDDEN, not pushed)
[two-cities-plan.md](two-cities-plan.md): Івано-Франківськ (90.0% of addressed buildings have a підчерга), Хмельницький (80.2%) and
Полтава (60.3%, below the 75% goal: the company's list leaves streets out). See them with `?testcity=1` on
`svitlomap.online/ivano-frankivsk`, `/khmelnytskyi`, `/poltava`; `?testcity=0` turns it off. Hours of all five cities
update without errors. Runs use 14-31 ms CPU (pay at about 40, see [cron-cpu-plan.md](cron-cpu-plan.md)).
- **Хмельницький part 2 is REPLACED, do not load `khmelnytskyi_part2.sql`:** its replacement is loaded, see «Хмельницький: more data» below.
- **The user decides:** when to show each city, whether to show Полтава, the doubled street types in search («бульвар Шевченка бульвар», in all
  cities), pushing to GitHub. Showing a city also needs the page title, share preview and app description.
- **Not checked:** a real phone, live pushes and return alerts for the new cities, the flight between cities on the live site.
- All 5 cron triggers of the free plan are used: a sixth city needs a shared trigger or the paid plan.

## Хмельницький: more data, 2026-12-22 (step 1: map LIVE BUT HIDDEN, addresses LOADED 2026-12-23 02:20 Kyiv)
[khmelnytskyi-more-data-plan.md](khmelnytskyi-more-data-plan.md): four street matches, 194 more buildings coloured, grey 19.8% ->
18.6%; none lost or changed. Live SQL `data/seed/khmelnytskyi_update.sql` (replaces part 2) is LOADED (52,102 writes): **do not load it again.**
Live Хмельницький: houses 13,592 -> 30,958, streets 1,304 -> 1,302; the other four cities' counts are unchanged. Database before the load: bookmark
`0000080a-00000004-0000514a-3a612c7c92b14f477354a6cc5bea2d59`. No deploy was made. Not checked: search in the app. The map part was deployed before.
About 47,900 of the free plan's 100,000 writes were left for the day (until 02:00 Kyiv on 2026-12-24), minus the usual jobs.
**Next, the user decides:** steps 2 and 3 of the plan, and when to show the city.

## CC BY test removed, 2026-12-21 (committed 2026-12-22)
On the user's request the case «credits Svitlobot under CC BY 4.0» is gone from `apps/web/test/city-hours.test.ts`, so the
"1 known failure (CC BY credit)" named in older sections no longer applies. The app's texts are unchanged: «Про застосунок»
names and links Світлобот, without the CC BY licence. Old copies in `.claude/worktrees` keep the test; the new root `vitest.config.ts` makes `npm test` skip them (893 pass, 0 fail). New project rule in CLAUDE.md: never change data outside the project folder.

## Вінниця addresses from the user's file, 2026-12-21 (LIVE, not pushed)
**Worker version `e3f4fcd8-e1ba-4a65-b503-682c57b1660f`**, code of `9704290` plus two uncommitted edits by someone else (user:
«deploy as is»): `about-cities.ts` (the «Світлобот» link is emptied) and `city-hours.test.ts` (CC BY credit test removed).
`vitest.config.ts` is new and also uncommitted. **Commit the `about-cities.ts` edit or decide against it: a deploy without it undoes it.**
[vinnytsia-voe-answers-plan.md](vinnytsia-voe-answers-plan.md), result at the end: 956 addresses with a підчерга (user's file, 18 wrong
or doubtful ones dropped, collected from VOE's lookup; exception approved by the user), grey 58.7% -> 54.1%.
`vinnytsia_added.sql` was loaded `--remote` (20 streets, 962 house rows, 3,868 writes); **do not load it again**, it fails on repeated
keys. `data/seed/vinnytsia_addresses.sql` now equals the live rows: copy it before the next import.
Rollback: `npx wrangler rollback 082c8a60-da13-43e5-b53f-772d3f13e315` in `apps/worker`; the added rows can stay. Database before the load:
bookmark `00000513-00000004-00005148-82ca64fb3c587f2eea264939187bbb54`. Not checked, on the user's word: the live site after the
deploy, a real phone.

## «Відгук» is not selected any more, 2026-12-21 (LIVE, not pushed)
Worker version `082c8a60-da13-43e5-b53f-772d3f13e315`, commit `cd7ed4b`, web only. Text of the controls over the map cannot be
selected (`home.css`); plan at the end of [ux-fixes-plan.md](ux-fixes-plan.md). Live files match the build. Not checked: a long
press on a real phone. Rollback: `npx wrangler rollback 1ba3af89-574b-481f-9916-2fbda12725ab` in `apps/worker`.

## Release of F1-F5, 2026-12-21 (both deploys LIVE, not pushed)
Built on branch `release`, worktree `.claude/worktrees/release` (from `9543fed`, map speed left out on the
user's choice). **Merged into `ux-fixes` on 2026-12-21**. Not pushed.
- **Deploy A = F1 + F2 + F5, LIVE 2026-12-20** as Worker version `fb65711f-c549-4e77-b0ea-deb071362aae`, commit
  `9c8e7df`, migration `0005` applied. Rollback: `npx wrangler rollback b26aa766-58a9-46b7-b40f-a1d95e6f3a6b`.
- **Deploy B = F4 (`a61afb8`) + F3 (`ba3e20b`): LIVE 2026-12-21** as Worker version
  `4ac57535-847f-437a-8286-d568a0f31b70`, migration `0006` applied. 888 tests pass,
  1 known failure (CC BY credit), type check and web build pass. Live checks: page, `sw.js`, `push-handler.js`,
  main JS, CSS and both manifests match the build; both schedules 200; missing file 404; both indexes exist; a Lviv cron
  run on this version ended "ok". Rollback: `npx wrangler rollback fb65711f-c549-4e77-b0ea-deb071362aae`; `0006` can stay.
- **F4:** each cron run undoes push claims held over 15 minutes (`db/stale-claims.ts`), so the push is planned again.
- **F3:** a new push address gets one test push «Сповіщення увімкнено» before it is stored (`alerts/push-check.ts`);
  refused sign-ups answer 424 `push_failed`; 120 alert writes a day per IPv6 /48; the owner is emailed once a Kyiv day
  from 400 alerts (`alerts/cap-alarm.ts`). Beyond the plan: when an already enabled address is re-sent and the test push
  fails, the app shows it as unconfirmed and tries again later instead of turning it off.
- Not checked: a real phone sign-up, a real owner email.
- Migration `0007` (drop `houses_position`) is not written; it must go before the next address import.

## Audit fixes F1 and F2, 2026-12-20 (LIVE in deploy A, not pushed)
[audit-fixes-plan.md](audit-fixes-plan.md) (result at the end), findings in [audit-report.md](audit-report.md). Refused
report tries are now counted (30 an hour per phone, 90 per network, table `rate_tries`), an area check comes before any
database read, house lookups use the new index `houses_strip`; Lviv emails the owner after 6 failed schedule runs
(once a Kyiv day, quiet until 06:00 Kyiv when LOE still shows yesterday). Migration `0005_report_limits.sql` must run
before the Worker, not on an address-import day. **Migration `0007` (drop `houses_position`) is not written and must go
before the next address import.** Tests: 864 pass, 1 known failure (CC BY credit).

## Map speed, 2026-12-21 (LIVE as `1ba3af89`, not pushed)
[map-speed-plan.md](map-speed-plan.md), see "Final result". Steps 2, 3, 4 and 6 are in; the user dropped step 5
(buildings wait until needed). A saved open shows the zones about 3x sooner on the 4x slower processor (30.4 s → 11.4 s,
5 runs); no other case is slower beyond the spread. Checked in the Browser pane at 375 px on the local app; what needs a
phone's location (reports, «Де я», «Повернути») was not. **Deployed on the user's go; live checks: page, sw.js, both manifests 200, main JS matches the build, preload present, missing file 404. Next: the user tries reports, Де я, Повернути on a phone.** Before it: (web only, no migration; rollback
`npx wrangler rollback 4ac57535-847f-437a-8286-d568a0f31b70` in `apps/worker`). The deploy must come from `ux-fixes` (merged
with `release`), with `data/out/` and `data/out/vinnytsia/` in place. Measuring script: `scripts/measure-map/`.

## Blank page after a deploy, 2026-12-20 (LIVE since deploy A, not pushed)
**First live as Worker version `b26aa766-58a9-46b7-b40f-a1d95e6f3a6b`, commit `9543fed`.**
[deploy-blank-page-plan.md](deploy-blank-page-plan.md), with result and checks. A missing file now gets a 404 from the Worker
instead of the start page (`http/app-page.ts`, `not_found_handling = "none"`); the page reloads itself up to twice when its
script or styles are gone, then shows a message with a button (`apps/web/index.html`). 832 tests pass, 1 known failure
(CC BY credit). No migration. Rollback:
`npx wrangler rollback 002f85ba-5959-4ebd-9dc7-fb9c905c9c99` in `apps/worker`.
Live checks: page, `/vinnytsia`, `sw.js`, main JS, CSS and both manifests match the build; `/assets/none.js` 404 with `no-store`;
every file the service worker saves exists; schedules 200; Вінниця is coloured in the Browser pane. Not checked live: the reload
and its message (tried locally only), installing the service worker (the pane cannot), a real phone. It protects pages opened from
this version on.

## City switch, 2026-12-20 (LIVE, not pushed to GitHub)
**New city flight, went live 2026-12-20 as Worker version `002f85ba-5959-4ebd-9dc7-fb9c905c9c99`, commit `92ffb40`, not pushed:** softer start and landing of the flight, faster middle (last section of
[city-switch-plan.md](city-switch-plan.md)). The user's PC has reduced motion on, so it jumps there instead of
flying; the user chose to keep that. **In the same version:** the building files wait for the
landing (no long freeze, city coloured before it lands) and a 150 KB picture of the land lies under the map in flight
(end of the same plan). A new city needs the picture made again: `node scripts/flight-picture/make.mjs`.
Rollback: `npx wrangler rollback a4b33298-1055-4c30-9967-7f22d4d3e9c7` in `apps/worker` (web only, no migration).
Live checks: page, `sw.js`, main JS, picture and both manifests match the build; schedules 200; a flight each way
(reduced motion bypassed) is coloured with the picture in every frame. Not checked: a real phone.
**Seen right after the deploy:** one blank page in a browser without the service worker. It got the old start page,
whose script is no longer on the server (the answer is `index.html` with status 200). A reload fixed it. Any deploy can
do this to someone for a short time. Fix live, see the section above.

**Live as Worker version `a4b33298-1055-4c30-9967-7f22d4d3e9c7`, commit `c5e2c5c`.** The bug it fixes: switching the city inside the app never loaded the new city's map data, so
the map stayed uncoloured until the app was opened again (both directions). Now data loads on every switch
(`followOpenCity` in `city-data/load-city.ts`), the flight between cities takes 1.8 s instead of 5-6 s (`features/map/city-flight.ts`; first built as a jump, changed by the user), «Де я» and «Де зарядитись»
open the city the phone is in (`features/city/follow-point.ts`). 801 tests pass. Plan, result, timings and what
was not checked: [city-switch-plan.md](city-switch-plan.md).
- Rollback: `npx wrangler rollback 84f4e13d-b841-42aa-82b1-6921e8245aa0` in `apps/worker` (brings the bug back). No migration.
- Live checks: page, `sw.js`, main JS, CSS and both data manifests match the build; both schedules answer 200; a switch
  each way in the Browser pane is coloured; the new «Про застосунок» text shows. Not checked: a real phone.
- Saved city: coloured 2.3-3.2 s after the tap, 0.5-1.3 s after the flight ends. Proposed: hand saved files to
  the map one by one, zones first.
- **«Про застосунок» texts shortened by the user, committed as written.** They drop the CC BY credits (Світлобот
  with its link, Lviv's address register), the note that the format was changed, and the line that OpenFreeMap sees the
  IP address. **One test fails on purpose** (`city-hours.test.ts`, «credits Svitlobot under CC BY 4.0»): it was not
  loosened, since the licence asks for the credit. Decided 2026-12-21: the user had the test removed.
  Told about it, the user chose «Deploy as is».

## Вінниця launch, 2026-12-20 (LIVE)
**Live as Worker version `84f4e13d-b841-42aa-82b1-6921e8245aa0`, commit `904a4e2`, pushed to GitHub `main` and `ux-fixes` the same day.**
Both cities are shown to users. Plan, result and what was not checked:
[vinnytsia-launch-plan.md](vinnytsia-launch-plan.md).
- **Hide Вінниця again:** `npx wrangler rollback 10174a60-aeb2-417b-ab91-ac2950a93fa6` in `apps/worker` (same code,
  `live: false`). **Never roll back to `93958b4e` or older**: migration `0004` is applied, and those versions
  cannot save schedules.
- Later deploys need `data/out/vinnytsia/` in the main folder, or the city's map data disappears.
- Next: try it on a real phone; more Вінниця addresses (58.7% grey); a Threads post only on the
  user's go.

## GitHub README, 2026-12-20 (DONE)
[readme-plan.md](readme-plan.md): short Ukrainian README with three screenshots, pushed to GitHub `main` as
`d434e35` (cut from `32e70ef`) and merged into `ux-fixes`. Feature 3 (`5c81522`) and two docs commits are
still not pushed. Retake the pictures: `node scripts/readme-pictures/make.mjs` (needs Edge, 05:00-17:00 Kyiv).
The plan file, this note and the CLAUDE.md line are uncommitted. User still to set the repo's description
and website on GitHub.

## Round 8 planning, 2026-12-19 (nothing built)
[next-features-plan.md](next-features-plan.md): six requests (offline schedule, location once,
several cities, Вінниця + Стрижавка, faster loading, support button). Order 4 → 6 → 1 → 5 → 2 → 3.
Feature 4 grilled and its plan drafted; feature 6 (monobank jar in «Про застосунок», link later)
planned. Both approved 2026-12-19. **Built 2026-12-19 and LIVE as Worker version `d5fd7176-2f04-4ce9-9bc5-7e96d99182b2` (commit `726fdf9`, deployed from the clean main folder with `data/out`; rollback: `npx wrangler rollback 5927bec2` in `apps/worker`). Live checks: index.html, sw.js, main JS, zones and places match the build; `/api/schedule` answers; the bundle holds the jar link. Not checked live: the offline case with `/api/schedule` blocked, a real phone. Not pushed. Details:** see "Result" in the plan. Next: `SUPPORT_URL` is set (jar link, 2026-12-19). **Feature 1 (ask for location less) LIVE 2026-12-19 as Worker version `96017e00-4cb4-4159-b69f-fd75c0625a2e`** (commit `161f555`; rollback `npx wrangler rollback d5fd7176-2f04-4ce9-9bc5-7e96d99182b2` in `apps/worker`); see "Result, feature 1" in the plan. Not checked on a real phone. Next in the order: feature 5 (faster loading), then 2 and 3. **Feature 5 grill round 1 done 2026-12-19** (see "Grill, feature 5" in the plan); grill rounds 1-2 done and first load measured (see "Measurement, feature 5"); plan drafted ("Plan, feature 5"), approved 2026-12-19 («build feature 5»), **BUILT the same day as `9df578b` (now `fd70797` after the history rewrite) and LIVE 2026-12-19 as Worker version `af66895d-dc82-47a9-9dcd-bbcb56370265`** (rollback `npx wrangler rollback 8b8ee081-2f4a-4e41-b70c-8e8111f935f8` in `apps/worker`; live checks in "Result, feature 5"): see "Result, feature 5" in the plan (765 tests pass; local slow-4G first colour 12.6 s, was 14; every data file downloaded once). **Live slow-4G measured 2026-12-19: colour 7.8 s (was 14), coloured buildings 11.6 s (was 20), all 16.6 s (was 32), 2.5 MB without tiles; targets met** (table in "Result, feature 5"). **Real phones 2026-12-19: the user reports features 4, 1 and 5 work.** One report: something on the map "sometimes gets selected" (user's words: «remove selection on opendatamap»); the user says it is the map credits text (bottom right). Then features 2 and 3 (feature 2 not grilled yet).

**Feature 2 (several cities) grilled, planned, approved, BUILT 2026-12-19 (commit `426fa05`) and LIVE the same day as Worker version `93958b4e-579e-4b11-9cb7-690bf5750586`, not pushed.** Rollback `npx wrangler rollback d077be90-00dc-4579-afb2-e147fac4256a` in `apps/worker`. Live checks: `/`, `sw.js`, main JS and `data/lviv/manifest.json` match the build; `/api/schedule` 200; `/api/houses` gives houses for `city=lviv`, `[]` for `city=test`. Hidden for users until a second city is live; not checked on a real phone. See "Result, feature 2" in [next-features-plan.md](next-features-plan.md): picker, chip, start flow, `/<city>` links and city on saved lines are all hidden until a second city counts; the hidden test city is `?testcity=1` (`?testcity=0` off). 805 tests pass. Deploy only on the user's go (nothing visible changes). Next: feature 3 (Вінниця + Стрижавка) once the hours comparison job says which source to use.

**Rule added 2026-12-19 (user): every city has the same features as Lviv.** Recorded in
[decisions.md](decisions.md) («Several cities»). Feature 3 ends with a parity check against Lviv
(«Parity check, feature 3» in [next-features-plan.md](next-features-plan.md)). Each difference is
fixed, or the user approves it as an exception, before Вінниця is shown to users.

**Feature 3 re-grill done 2026-12-19** (Svitlobot only): half-hour cells, no source line, Svitlobot CC BY credit, read every 10 min on its own trigger, owner email after 1 h of failures, no more data hunting, launch only at ≤25% grey. See «Re-grill, feature 3» in [next-features-plan.md](next-features-plan.md). **«Plan, feature 3» approved 2026-12-19, build in progress** (import by an Opus subagent, D1/Worker/web in the main session). **BUILT 2026-12-19 (steps 1-12), committed on `ux-fixes` as `5c81522`, not deployed, Вінниця hidden.** See «Result, feature 3 import», «Result, feature 3» and the parity table at the end of [next-features-plan.md](next-features-plan.md). 791 JS + 137 Python tests pass. **Launch bar NOT met: 58.7% of Вінниця's addressed buildings are grey (bar ≤25%)**: VOE's PDF misses whole private-house districts. Next decisions for the user: (1) deploy the hidden build (remote migration `0004` first, then the two Вінниця seeds `--remote`, then deploy; running.md), (2) how to cut the grey share (more address data, looser whole-street rule = 50.4%, or launch anyway as an exception), (3) page title «у Львові» at launch. **Data search done 2026-12-19** («More address data for the grey share» in [data-sources.md](data-sources.md)): no new source; the VOE lookup is behind Cloudflare, the old PDF is the same list, zone fill only reaches 52.7%. Options for the user: ask VOE, crowd-shared підчерга, or launch with a named exception. Local DB has 0004 + Вінниця seeds. (13 steps: VOE PDF import, Стрижавка by nearest road, zones/places per city, a `city` column in D1 via migration `0004`, Svitlobot job on its own cron, failure email, API and web by city, parity check; 3 open questions in the plan).

**Control sample built 2026-12-20, uncommitted:** 50 Вінниця houses with a known підчерга, for checking a new
source: `data/vinnytsia/control-addresses.csv` and `control-expected.csv` (gitignored), made by
`scripts/import/vinnytsia/{control,export_control}.py`, tests in `test_control.py`. 140 Python tests pass.
Not yet used: there is still no source to check.

**Address data spec drafted 2026-12-19, rest not built:** [vinnytsia-address-data-spec.md](vinnytsia-address-data-spec.md)
(export of grey addresses, answers file, merge rules). Fetching from VOE's site is left out (bot check, needs
VOE's permission). The user does not want to look houses up by hand and expects no answer from VOE. Counted:
the 154 largest streets missing from the PDF would reach the 25% bar. Still for the user to decide: a formal
information request to VOE, or launch grey and let residents share their підчерга.

### Plan: credits text not selectable (built 2026-12-19 as `3ce7093`, LIVE)
Result: the rule is in `map.css`. Browser pane at 375 px on `wrangler dev`: a double and triple click
on the open credits select nothing, the OpenFreeMap link still opens, a tap on the map still closes
them. 778 tests, type check and build pass. Not checked on a real phone.
**LIVE 2026-12-19 as Worker version `d077be90-00dc-4579-afb2-e147fac4256a`** (from the main folder at
`3ce7093`; the untracked `voe-client.ts` is imported nowhere, so not in the bundle). Live checks: `/`,
`sw.js`, `data/lviv/manifest.json` and the CSS match the build, the CSS has the rule,
`/api/schedule` 200. Rollback: `npx wrangler rollback af66895d-dc82-47a9-9dcd-bbcb56370265` in `apps/worker`.
Cause: `map.css` blocks selection only on the map canvas; the credits box (`.maplibregl-ctrl-attrib`)
sits outside it, so a long press near the corner highlights its text.
1. `apps/web/src/features/map/map.css`: on `.map-view .maplibregl-ctrl-attrib` add
   `user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
   -webkit-tap-highlight-color: transparent`. The ⓘ button and the credit links keep working.
2. Check in the Browser pane at 375 px: a double click / long press on the credits selects nothing
   (`getSelection()` empty), ⓘ still opens and closes them, links still open.
3. Tests, type check, build; commit on `ux-fixes`; deploy only on your go.

## Pushed to GitHub, 2026-12-19
User: «Push and start runner». `main` = `ux-fixes` = `d1ce55d`, force-pushed with lease (also `zone-fixes`);
the rewritten history (noreply author, no old subdomain) is now on GitHub. The comparison workflow is on
`main`; its scheduled runs fail until the user adds secrets `CLOUDFLARE_API_TOKEN` (only «Account → D1 →
Edit») and `CLOUDFLARE_ACCOUNT_ID`. Then: delete the error rows, one manual run, check the report
(runner steps 4-5 in [vinnytsia-compare-plan.md](vinnytsia-compare-plan.md)). `gh` is not installed. **Secrets added, error rows deleted, first manual run 13:28 UTC: svitlo.live answers GitHub with HTTP 403 too (same as the Worker). Stopped; waiting for the user's decision (disable the workflow; which way to compare or which backup). The workflow still runs every 15 min, writing error rows.** **User chose «Svitlobot only» (no backup, comparison dropped); wind-down plan approved and DONE in code 2026-12-19 (committed on `ux-fixes`, see «Wind-down result» in vinnytsia-compare-plan.md). Waiting for the user's go: remote migration `0003` (drops the table) and plain fast-forward push of `main` + `ux-fixes`. User still to delete token «Vinn» and the two GitHub secrets, and disable the workflow. Feature 3 itself is next (Svitlobot only).**

## Feature 3 data check, 2026-12-19 (downloads in `data/vinnytsia/`); comparison job LIVE
VOE address list PDF found and readable; VOE daily hours only behind a Cloudflare bot check, chat bots
or a login cabinet. See «Вінниця + Стрижавка» in [data-sources.md](data-sources.md). Downloads done (VOE PDF, city register, OSM). The VOE
site does not open in the browser pane; the user wants it as the only hours source, which needs VOE's
permission. Then the user chose svitlo.live/vinnitsya as the hours source (readable, hourly only, no terms);
see data-sources.md. Feature 3 grilled (3 rounds, recorded in next-features-plan.md): Svitlobot main, svitlo.live backup,
a week-long comparison job first. User confirmed. Comparison job plan drafted in [vinnytsia-compare-plan.md](vinnytsia-compare-plan.md).
**Approved 2026-12-19 («Approve, stop early»: stop after 3 agreeing days in a row), built and LIVE the same
day as Worker version `ea168b80-16a6-4faf-bbe8-81f759f37306` (commit `b3ec8ef`; migration 0002 applied
remote; rollback `npx wrangler rollback 96017e00-4cb4-4159-b69f-fd75c0625a2e` in `apps/worker`). Not pushed.** New files: `packages/shared/src/{hour-slots,svitlobot-parse,svitlolive-parse,hours-compare}.ts`,
`apps/worker/src/vinnytsia/{fetch-text,svitlobot-client,svitlolive-client,compare-job}.ts`,
`apps/worker/src/db/vinnytsia-compare.ts`, `migrations/0002_vinnytsia_compare.sql`,
`scripts/admin/vinnytsia-{report-text,compare-report}.ts`, tests and fixtures; changed `index.ts`
(cron dispatch), `wrangler.toml` (`*/15` trigger), `schema.sql`, `package.json`, `test/shims.d.ts`, running.md.
749 tests pass, type check clean, local run works (0.7 ms CPU estimate). First finding: on 19 Dec Svitlobot
says no outages, svitlo.live shows outages in all 12 subqueues. **Live blocker (08:45 UTC run): svitlo.live answers the Worker with HTTP 403** (200 from the user's PC),
so every row is `error`; see «Live result» in the plan. User chose to run it from their PC; «PC runner» approved and built (see the plan), then the user
wanted it not local: «GitHub Actions runner» plan approved; the PC task (`schedule.ps1`, now deleted) was never created, and the Worker without `*/15` is not deployed
(feature 5 is committed as `9df578b`; deploying it deploys this too). **GitHub Actions runner step 1 built 2026-12-19** (`http-d1.ts`, `run.ts --d1`, `COMPARE_UNTIL`, workflow file; merged into `ux-fixes` as `b850fb5`; **Worker without `*/15` LIVE as `8b8ee081-2f4a-4e41-b70c-8e8111f935f8`** (commit `72c7a59`, clean worktree; rollback `npx wrangler rollback ea168b80-16a6-4faf-bbe8-81f759f37306`); not pushed, no secrets, live DB untouched; see the plan). Then: read the report daily
(`npm run vinnytsia-report -- --remote`); when it says the stop rule is met, or after 7 days, disable the
workflow on the user's go and write the result into data-sources.md (plan step 7). Still open: «Grill, feature 5» in
next-features-plan.md holds feature 3's round 2-3 answers; move them on the user's OK.

## Missed push, 2026-12-17 (investigated, nothing changed)
The user got no push when the schedule changed. Live data at 18:24 UTC: LOE cancelled every outage for
today at 20:09 Kyiv (all groups «Електроенергія є»), and tomorrow is not published yet. The 18:10 UTC run
claimed a «today changed» push for all five 5.1 phones (their 3rd today, the daily cap) and the queue
cleared the claims, so each went to Apple. The 3.1/4.1 phone (`f46611`) had already had its 3rd at 15:50
UTC, when its outages were cancelled. Phone `8b42dc` (5.1) opened the app at 18:21 UTC.
Cannot tell "sent" from "refused" afterwards: `deliver.ts` settles both, and the Worker keeps no logs
(no `[observability]` in `wrangler.toml`). Unchecked suspects: Apple refused it (would log
`push refused <status>`); the same tag `today-changed-<date>` as the day's earlier change push replaced
it quietly; Focus or notification settings on the phone. The user confirmed: their phone is on 5.1, the missed push is the 20:10 one.
Fix **live as `5927bec2`** (commit `217ed04`): [missed-push-plan.md](missed-push-plan.md) (logs, a summary
line per group, a tag of its own for each change push). 686 tests pass. Next: at the next change push, read
the `pushes:` line in the Worker's Logs page; see whether the iPhone shows it.

## Public launch (steps 1-4 live 2026-12-15 as `453337c8`, `92b3fff` on `ux-fixes`, not pushed)
[public-launch-plan.md](public-launch-plan.md): the user wants to promote on Threads after the open
beta, **on the free plan until there are users**. Visits are not counted.
Live: pushes 6 at a time (`apps/worker/src/push/send-all.ts`), 600 calls a minute per IP, no refreshes
while hidden (`apps/web/src/state/refresh-while-shown.ts`), preview tags and the approved picture
`apps/web/public/share.png` (redraw: `node scripts/share-picture/make.mjs`, needs Edge or Chrome),
Threads' browser in `platform.ts`. Alert caps: 150 pushes a run through the queue, 500 alerts.
Checked: 662 tests, live files match the build, preview tags, API, map in the Browser pane, service
worker in headless Edge.
**Live 2026-12-15: [cron-cpu-plan.md](cron-cpu-plan.md)**, a lighter run and pushes through a queue (150 a run). Scheduled
runs use 8-24 ms CPU, over the written free limit of 10, but a test found nothing stopped under 50 ms.
**When to pay:** a live run ends `exceededCpu`, a scheduled run passes about 40 ms, about 100 phones with alerts (6 on
2026-12-15), or Worker requests near 100,000 a day. Check the first two after each big post: `npx wrangler tail svitlomap
--format json`, `outcome` and `cpuTime` of the cron event, or the Worker's Metrics page. After paying:
`pushesPerRun` 500 and `totalAlerts` 2,500, deploy, measure.
Count phones, from `apps/worker`: `npx wrangler d1 execute svitlomap --remote --command "SELECT COUNT(DISTINCT device_hash) FROM alerts"`.
Next: the user tests the link from a Threads post on a real iPhone and Android (preview, guide, copy
button). Step 5 (Google, beta wording) only when the user says the launch is on.
Rollback: see [cron-cpu-plan.md](cron-cpu-plan.md).

## Install guide (went live 2026-12-15 as `7fa36642`, `441b624` on `ux-fixes`, not pushed)
[install-guide-plan.md](install-guide-plan.md): «На головний екран» button and `/install`, with iPhone or
Android steps by phone. Files: `features/install/`, `state/{platform,install-prompt,install-hint}.ts`,
`app/{InstallButton.tsx,catch-install-offer.ts,use-install-link.ts}`, `scripts/install-guide/pictures.py`.
The Russian labels on two iPhone pictures are redrawn in Ukrainian. Live files match
the build and the live guide opens for a faked iPhone, Android and Instagram. Not checked: a real
iPhone or Android, real Telegram. The original screenshots are only on this PC (gitignored).
To go back: `npx wrangler rollback d34e15cb-aaa3-41f5-9bbd-1c7b706de0c1` in `apps/worker`.
Next: try `svitlomap.online/install` on real phones.

## Reviews to Gmail (live 2026-12-15, `da22519` on `ux-fixes`, not pushed)
Went live as Worker version `6d9a0840` (commit `da22519`, deployed from a clean worktree).
[feedback-email-plan.md](feedback-email-plan.md): the Worker emails a copy of each «Відгук» through
Cloudflare. Files: `apps/worker/src/feedback/{email,notify}.ts`, `routes/feedback.ts`, `env.ts`,
`wrangler.toml` (`[[send_email]]`), `test/feedback-email.test.ts`; privacy line in `about-text.ts`.
Email Routing is on, the address is verified and `FEEDBACK_TO` is set. 627 tests pass; live files
match the build and `/api/schedule` answers. A real review arrived in Gmail (user, 2026-12-15).
To go back: `npx wrangler rollback c15845e1-61ec-4b43-83ec-47a9f9224617` in `apps/worker`.
Later deploys must include `da22519`, or the emails stop.

## Performance (live 2026-12-15, `b6c1e08` and `dd653a0` on `ux-fixes`, not pushed)
**Went live as `60ea38c3`** (commit `dd653a0`, which includes the review emails).
`dd653a0` fixed a second 60 s wait for grey buildings when the service worker is not ready.
[performance-plan.md](performance-plan.md): fixed cached `/api/schedule` and `/api/reports` answers
telling phones to keep them up to 4 hours; less map work; MapLibre in its own file; grey buildings
in a second file loaded after the coloured ones. 631 tests pass. Checked live: cached answers count
down from 60 / 30 s, data files and `sw.js` match the build, the app moves to the new schedule.
Not checked: a phone, offline start, a slow first visit, the update from the old version (the
Browser pane cannot register the live service worker). Phones on the old version may keep an old
copy for up to 4 hours or until they update.
Seen while deploying: a page opened in the seconds of the switch can be blank (old index.html, its
script already gone); a reload fixes it.
To go back before this work: `npx wrangler rollback 6d9a0840-b072-47cc-ad7a-7df71c031287` in `apps/worker`.

## Оброшине (live 2026-12-15 as `d34e15cb`, merged into `ux-fixes`, not pushed)
[obroshyne-plan.md](obroshyne-plan.md) has the result, what was not checked and how to go
back. **Later deploys must include `88991fc` and this `data/out`, or the village disappears.** The new `data/` (gitignored) is in the main folder.
- Import: `common/villages.py`, `villages/`, `addresses/village.py`, `places/villages.py`,
  `zones/village.py`. Lviv's output is identical to before.
- App: `SERVICE_AREAS`; marking a house: `features/lines/{MarkHouse.tsx,mark-house.ts,
  use-mark-house.ts}`, `setPointWithAlert` in `alert-controller.ts`, `app/LocateButton.tsx`.
Next: try it on a phone, above all marking a house with «Сповіщати» already on.
Also found: LOE's feed of outages happening now ([data-sources.md](data-sources.md)), a possible
separate feature.

## UX fixes, round 7 (built and live 2026-12-15, `5274d1a` on `ux-fixes`, not pushed)
[ux-fixes-plan.md](ux-fixes-plan.md): all six points are built. Web app only, so no migration.
- Keyboard: `app/keyboard-inset.ts`, `app/use-keyboard.ts`, `sheet.css`.
- Map: `features/map/credits-control.ts`, `press-hold.ts`, `use-map-hold.ts`.
- Addresses: `features/search/AddressPicker.tsx`, `DraftPicker.tsx`, `use-address-lookup.ts`,
  `lookup-rules.ts`; `App.tsx` hands the picker to `SavedLines` (features do not import each other).

Checked: tests, type check, build, and the Browser pane at 375 and 320 px with a faked keyboard
and faked touches. **Not checked: a real iPhone or Android (keyboard, hold, vibration).**
Deployed as `afcd17e7` from a clean worktree; live files match the build, `/api/schedule` answers.
To go back: `npx wrangler rollback 2cc4d085-719a-4699-b734-33d796ad1f7c` in `apps/worker`.
Next: try the keyboard and the hold on a real iPhone and Android.

## Update button (built 2026-12-15, live, `d4f68a6` on `schedule-alerts`, not pushed)
[update-button-plan.md](update-button-plan.md): a small «Оновити застосунок» button on the home
screen when a new version is waiting (`state/app-update.ts`, `app/register-sw.ts`,
`app/UpdateButton.tsx`). Tests and a build-to-build check in headless Edge pass; not tried on a
real phone. Deployed as version `2cc4d085` from a clean worktree of `d4f68a6` plus the domain
`wrangler.toml` and the four small-fix files (all committed since). Live files match the build, `/api/schedule` answers. People first see the button at the
next deploy, once they have fully closed and reopened the app to get this version.

## Custom domain (done 2026-12-15)
Live at <https://svitlomap.online> (Worker version `e60dd029`, see "Small fixes" below); `workers.dev` is off. Checks passed:
[custom-domain-plan.md](custom-domain-plan.md). "Always Use HTTPS" is on (http:// gives 301 to https, checked 2026-12-15). Left: the user's www redirect rule. Deployed from a clean worktree in the session scratchpad.
Caution: another session has unfinished schedule-alert work in this folder; deploy only from a clean tree.

## Small fixes: outside tap, http (approved, done and live 2026-12-15)
User report: (1) a tap outside a form should close it, e.g. street search; (2) "Місцезнаходження
доступне лише ... HTTPS або localhost" shows up (the user was on http://svitlomap.online).
Found: "Мої лінії" and "Де зарядитись" already close on a tap outside (`sheet-backdrop`).
Address search ("Адреса") and "Про застосунок" have no backdrop. Cause of (2): http:// is served
with 200, no redirect, so the browser blocks location.
1. Add the same `sheet-backdrop` (tap closes) to `AddressSearch.tsx` and `AboutSheet.tsx`.
   Not to "Нове місце": there a tap on the map picks the point, so it must reach the map.
2. User, dashboard: SSL/TLS > Edge Certificates > Always Use HTTPS (the real fix for 2).
3. Backup in code: a short script at the top of `apps/web/index.html` that reloads the page on
   https when it was opened on http and the host is not localhost. Covers old links and caches.
4. User-facing text: drop "або localhost" from `use-location.ts` (users don't know the word).
5. Tests and build; check in the Browser pane on the dev server.
6. Deploy: the folder holds another session's unfinished schedule-alert work, so deploy only
   from a clean worktree of the live commit plus these files (as for the custom domain).
   User chose: deploy now.

Result: steps 1, 3, 4, 5, 6 done. The redirect script skips localhost, `*.localhost` and bare IP
addresses (a phone testing the dev server over the LAN). 534 tests pass and the typecheck is clean.
Checked in the Browser pane on `wrangler dev` and on the live site: both sheets close on a tap on
the map and stay open while you type; http://svitlomap.online moves to https. Deployed as version
`e60dd029` from a clean worktree (live commit `ca329d8` + the four files + domain `wrangler.toml`).
The four files are committed on `schedule-alerts`. Step 2 done by the user: http:// now gets a 301 from Cloudflare.

## Seed import scheduled again (2026-12-15)
The first job was stopped at about 22:20 UTC, before it ran. Restarted at the user's request: a
background job in the Claude app on the user's PC runs both seeds at 00:02 UTC (addresses, then places
only if addresses passes), from the scratchpad worktree. If the PC slept or the app closed, run them
by hand (commands under Round 6 below).

## Schedule alerts (built and live 2026-12-15, branch `schedule-alerts`, not merged or pushed)
[schedule-alerts-plan.md](schedule-alerts-plan.md): «Сьогодні | Завтра» on saved lines, and
pushes from LOE's schedule (tomorrow's schedule, a warning 20-30 min before an outage with its
end time, today's schedule changed). Grilled with the user; the last round's recommendations
accepted without discussion. Branch `schedule-alerts` cut from `round-6`.
- Step 0 done: rule 14 and the switch/quiet-hours rules in decisions.md. LOE item 256 seen live
  (see the plan's "What already exists"): format matches today's.
- Step 1 done: `ScheduleAnswer.tomorrow`, `TomorrowSchedule`; message kinds in `alert-types.ts`
  (`AlertLine.lat/lon` nullable); pure rules in `schedule-periods.ts` and
  `schedule-alert-rules.ts`; 118 shared tests, type check clean. Deviations from the plan: a line
  with several subqueues uses their union (one period list per line), so warning claims are per
  line (`date|line|start`), not per subqueue; a warned outage that moved is recognised by overlap
  with the warned one.
- Steps 2 (Worker, Opus) and 3+4 (web and service worker, Sonnet) run as parallel subagents.
- Steps 3+4 done (Sonnet; not looked at in a browser yet): `state/schedule-roll.ts` (rollover,
  merge), `features/lines/DaySwitch.tsx`, `app/open-link.ts` + `use-open-lines.ts` (`?lines=today|
  tomorrow`, or a service-worker postMessage when a window is open), whole-day `DayList`, countdown
  past midnight, «Сповіщати» without a building (lat/lon null), `push-handler.js` new kinds
  (plan's text split as title: body). 571 Vitest tests, type check, build pass. «Завтра» cards
  list periods per subqueue, as «Сьогодні» does.
- Step 2 done (Opus): `migrations/0001_schedule_alerts.sql` (alerts rebuilt with nullable
  lat/lon, `schedule_sent`), `alerts/schedule-{push,due,baseline,days}.ts`,
  `db/{schedule-sent,alert-devices}.ts`; cron runs updateSchedules, then schedule pushes, then
  cleanup. Row kinds tomorrow/today/warning; `tomorrow_changed` lists all the phone's lines;
  a stale tomorrow sends nothing. 594 Vitest tests, type check pass. DEPLOY ORDER: run
  `npx wrangler d1 migrations apply svitlomap --remote` before `wrangler deploy` (running.md).
- Step 5 (local, 2026-12-15 00:20 Kyiv): migration applied to the local D1; made-up today/
  tomorrow loaded; «Сьогодні | Завтра» checked in the Browser pane (whole-day list, no buttons on
  «Завтра»). Notifications are blocked in the pane, so a test alert row with a made-up FCM
  endpoint was used: the cron stored today's baseline silently, claimed and sent the 00:45
  warning, FCM refused the endpoint and the row was deleted; no tomorrow push (quiet hours).
  Not checked: a real push arriving on a phone, tomorrow and change pushes outside quiet hours
  (covered by tests only). Local D1 tip: the edge cache keeps `/api/schedule` answers; check D1
  directly. Existing quirk: a hand-picked line shows «Підчерга 1.1» twice.
- Seeds: see "Seed import scheduled" above. Not ours: `wrangler.toml` routes, custom-domain
  docs and their handoff sections and CLAUDE.md link; keep them out of schedule-alerts commits.
  Since 2026-12-15 the site is live on svitlomap.online with `workers_dev = false`: keep the
  `routes` line and `workers_dev = false` at step 7. `docs/running.md` holds both sessions'
  edits (our "Database migrations" section): commit only our hunk.
- Step 6 review (Opus) done. Fixed: no tomorrow push while all lines are unknown, and a line
  LOE fills in later counts as a change; push refusals other than 429/5xx keep the claim (no
  retry every run; return alerts too); web merge rolls the held tomorrow over first and ignores
  answers for an earlier day; `kyivEpoch` uses the real Kyiv offset and warnings are timed in
  real time (DST nights); a tapped push picks today/tomorrow from its date at the tap.
  599 Vitest tests, type check pass. Checked fine: claims across overlapping runs, caps, quiet
  hours, unknown never shown as "no outages", payloads, migration, privacy, file sizes.
- Decided 2026-12-15 (user): the first tomorrow push may go out until 00:30 (rule 10 in the
  plan). From 23:00 only a first push; after midnight `lateTomorrowPlan` sends it for the day
  that is now today, on the same record, once; the phone titles it «Графік на сьогодні» when its
  date is today. Also fixed a flaky cap test (push order varies). 601 Vitest tests pass.
- Free-plan CPU (user chose 2026-12-15): the VAPID header is signed once per push service
  origin per run (`push/vapid.ts`, cached on the per-run `Vapid`). Cap stays 30. Still check
  CPU time with `wrangler tail` on a busy run after deploy. 602 Vitest tests pass.
  Nothing committed yet.

- Committed `292c81f` on `schedule-alerts` (not pushed). Step 7 prepared 2026-12-15: clean
  worktree (detached at `292c81f`) in this session's scratchpad `deploy/`, plus the domain
  `wrangler.toml` (routes, `workers_dev = false`), the four live small-fix files, and
  `data/out` copied in (same as `apps/web/public/data`). 602 tests, type check, build and
  `wrangler deploy --dry-run` pass there. To go live, from that worktree's `apps/worker`:
  1. `npx wrangler d1 migrations apply svitlomap --remote` (rebuilds `alerts`, adds
     `schedule_sent`; the live D1 has no `d1_migrations` table yet, wrangler creates it).
  2. `npx wrangler deploy`. Then `wrangler tail` over one cron run (CPU, errors), and check
     `/api/schedule` has `tomorrow`.
  DONE 2026-12-15 22:4x UTC (user's go): migration applied live (both alerts kept), deployed
  version `521c2fa8` on svitlomap.online (domain settings and the four small fixes included).
  Live checks: `/api/schedule` has the `tomorrow` field (null: LOE had not posted the 16th),
  new push-handler served, page 200. The 22:50 cron: outcome ok, CPU 10 ms, no logs or errors;
  it stored today's baseline silently per phone (quiet hours). Watch: 10 ms CPU with no pushes
  is at the free plan's allowance; watch a run that sends pushes (`wrangler tail`), and if it is
  cut off, lower the cap or move to the paid plan. Not seen yet: a real schedule push on a
  phone (first chances: the tomorrow push when LOE posts the 16th, a warning before an outage).
  The deploy worktree was removed; `292c81f` is not pushed to GitHub.

## Round 6 (approved 2026-12-14; committed on branch `round-6`, deployed; seeds pending)
[round-6-plan.md](round-6-plan.md): A more houses from the city address register (found on the
portal, CC BY, CSV with points), B road strips (cause found in `zones/absorb.py`: long thin
slivers are filled), C read limits (per-IP binding and edge cache).
- B done (uncommitted): `absorb.py` fills a block only if its longest side is at most 250 m.
  Filled blocks 893 -> 564; no filled chain over 849 m. Zones rebuilt (4.1 MB, 1320 areas),
  copied to `apps/web/public/data/`. Checked in the Browser pane: the long road and rail lines
  are gone, the centre has no new gaps. Short dashes left along suburban roads are ground
  around real houses. 80 Python tests pass. Needs a redeploy to go live.
- C built (uncommitted): `GET /api/streets` and `GET /api/places` removed (unused; user's
  choice). Per-IP cap of 120 calls a minute on all routed `/api/*` (`src/http/read-limit.ts`,
  `[[ratelimits]]` binding `READ_LIMIT` in `wrangler.toml`), 429 with `retry-after: 60`.
  Public 200 GET answers kept in the edge cache (`src/http/edge-cache.ts`); a cached answer
  skips the cap; `cache-control: no-cache` (the app's fresh feed after a report) skips the cache
  and stores the new answer. Address search shows «Забагато запитів, спробуйте за хвилину.»
  on 429; POSTs refused by the cap show the general "try again" text. 531 Vitest tests, type
  check, build pass. Checked on the local Worker: 120 x 200 then 429; cached URLs still 200.
  Not checked live: whether the Cache API and the cap work on `workers.dev` (after deploy: a
  burst should get 429; a repeated GET should show `cf-cache-status: HIT` or be fast).
- Opus review of C done; fixed: cache key holds only the route's parameters (junk params and
  `no-cache` no longer reach D1); an accepted report or place forgets the cached feed; refused
  POSTs answer `rate_limited` with `retry-after`; `/api/alerts/off` is never capped; cached
  answers carry only the max-age left. 534 Vitest tests and type check pass. Remaining risk:
  `/api/address` with made-up house numbers misses the cache, about 4 rows a call, about
  0.7 million rows a day from one IP at the cap: accepted for the beta.
- A built (uncommitted): `scripts/import/addresses/register.py`, `register_match.py`, wired
  into `run.py`; 86 Python tests. Address, places and zone imports rerun; outputs copied to
  `apps/web/public/data/`; local D1 reloaded with both seeds. Coloured outlines 20,744 ->
  22,428; agreement with OSM where both exist 99.7%. Credit in About and building layer.
  Checked in the Browser pane (map draws, About text). Details: data-sources.md.
- Committed `f89129a` on branch `round-6` (not merged into `main`, not pushed). Deployed
  2026-12-14 22:00 UTC, Worker version `e0d983b1`: code, buildings, zones, places and streets
  files are live. Live checks: `/api/schedule` repeat answers `CF-Cache-Status: HIT`; the cap
  started a few minutes after deploy (a parallel burst of 200: 165 x 404, 35 x 429).
- NOT DONE: the new seeds are not in the live D1. `wrangler d1 info` showed 83,841 rows written
  in 24 h (the first deploy's load), and one load writes about 84k of the 100k free daily rows.
  After 00:00 UTC, from `apps/worker`, addresses first:
  `npx wrangler d1 execute svitlomap --remote --file=../../data/seed/addresses.sql`, then
  `--file=../../data/seed/places.sql`. Until then the live D1 lacks map points for some newly
  located houses and new place subqueues; nothing breaks.

## Deployed from the user's PC (2026-12-14)
- Zone build crashed on real data (GEOS "unable to assign free hole" snapping Voronoi cells).
  Fixed in `zones/split.py`: cells are snapped with `mode="pointwise"`, then `make_valid`.
- New `zones.geojson`: 4.2 MB raw (was 0.72), 1275 areas + 3999 borders, 193k vertices;
  served compressed at 0.88 MB (was about 0.2). Copied by hand to `apps/web/public/data/`.
  Tiling it (geojson-vt, desktop) takes 86 ms vs 198 ms for buildings; runs in MapLibre's
  worker, off the main thread. A slow phone may take a few hundred ms more on first draw.
- Live: `/api/houses`, schedule, reports, streets answer in about 0.35 s. `VAPID_SUBJECT`
  secret set to the user's mailto.
- Local D1: `wrangler dev` now uses a fresh store (the database id changed at deploy);
  schema, addresses and places were loaded again, and the cron fetched today's schedule.
- Checked locally at 375px in the Browser pane: zones draw with today's real schedule. Headless
  Edge draws no map here (live site too), so it is no use for map checks on this PC.
- Seen at city zoom: long coloured strips along roads into the suburbs. Not looked into.

Not checked:
1. Phase 5 step 7: the user's phone test of the live site, then the invite text.
2. The new buttons, house suggestions and zones on a real phone and real data.
3. Live: sending reports, adding places, alerts, CPU time; offline start; slow first visit.

Decisions for the user:
4. Address: done, <https://svitlomap.online> (2026-12-15).
5. More houses: Overture has no Lviv addresses; the city open data portal
   (opendata.city-adm.lviv.ua) is not checked. Option: give unaddressed buildings their
   neighbours' shared subqueue, shown as an estimate. Not built.
6. Zones do not follow user reports (only buildings do). Left out.
7. False returns: one person with two device IDs can alert subscribers within 300 m (Phase 4).
8. LOE's permission for reuse: closed, the user decided not to ask (2026-12-15).

Known gap: a midnight switch shown only in yesterday's schedule does not drop older reports.

## Zone fixes (2026-12-14, merged into `main`, pushed)
- Push subject default is `mailto:nburov06@gmail.com`; the live secret still needs
  `npx wrangler secret put VAPID_SUBJECT` (user).
- `zones/split.py` `split_blocks`: ground within 30 m of each house, holes under 0.3 ha filled.
  76 Python tests pass. Not run on real data: `data/` is on the user's PC. Rerun
  `scripts/import/zones/run.py` there and check zones size and the look.
- More houses: Overture 2026-11-18 has 0 addresses in Lviv. City open data portal not checked
  (host blocked in the cloud session). Neighbour inference not built (needs approval).
- Address: free subdomain rename or custom domain; user to choose before the beta.
- Second round (same branch): house number field with number keyboard, «абв» toggle and
  suggestions from new `GET /api/houses?street=<id>`; round «Де я» button bottom right;
  credits folded into MapLibre's compact ⓘ; «Відгук» button bottom left (opens the About panel);
  a tap outside «Де зарядитись» closes it; houses on several subqueues get "mixed" ground.
  544 Vitest and 78 Python tests, type check and build pass; checked in headless Chromium at
  375px against a local Worker with made-up data (no basemap: tiles blocked in the cloud).
  Not checked: a real phone, the real zones. Needs a Worker redeploy for `/api/houses`.
- Zones not following user reports: left out (would need live recolouring of zone pieces).

## Phase 5 (plan approved 2026-12-14, branch `phase-5`, uncommitted)
Plan: [phase-5-plan.md](phase-5-plan.md). The user added the in-app feedback form at approval.
- Steps 1 to 4 done: `POST /api/feedback`, `npm run feedback`, «Про застосунок» panel, noindex
  (`apps/web/public/_headers`), one buildings download on first visit (`precached-url.ts`).
  539 tests, type check and build pass; checked in the Browser pane at 375px against the local
  Worker. The local D1 has the `feedback` table, emptied after the test.
- Not checked: offline start after this change, a slow first visit, a real phone.
- Step 5 done (2026-12-14): live at <https://svitlomap.<account>.workers.dev>. D1 `svitlomap`
  (EEUR) seeded with streets, houses and places only; new push keys are Worker secrets, subject
  is the placeholder `admin@example.com`.
- Step 6: compression (brotli, buildings 2.3 MB), API answers, feedback write and read, service
  worker install and offline reload pass (headless Edge). The built-in Browser pane fails to
  register the service worker on the live site; Edge does not.
  First cron run fetched today's schedule at 13:40 UTC. Not checked live: sending reports,
  adding places, alerts, CPU time.
- Next: step 7, the user's phone test; then the invite text. Open: the address shows the
  account's subdomain, which the user may want to change before inviting. Nothing committed.

## Phase 4 (plan approved 2026-12-14, done on `phase-4`, 2026-12-14)
Plan: [phase-4-plan.md](phase-4-plan.md). Merged into `main` (not pushed).
- Built: countdown timers, «Сповіщати» switch on saved lines, push handler, Worker routes,
  tables and web push. Opus review done; fixes: 30-day expiry with a daily re-send, retry after
  a failed push, at most one push per line and subqueue per hour, no old service worker.
- Local setup: push keys in `apps/worker/.dev.vars`; new tables applied to the local D1.
- Open: one person with two device IDs can send a false return to subscribers within 300 m.
  Requiring two IP addresses would also block two phones on one Wi-Fi. User to decide.
- Telegram is out of scope; the user means another bot as a data source but has not named it.
- Step 5 passed: the user's iPhone received a return alert over a temporary tunnel (reports
  sent from the PC). Whether the first two sends showed up is unknown. Android not tried.
- Left in the local D1: the user's two test alerts and some test reports.
- Added at the user's request: tap behind «Мої лінії» closes it, «Дім» moves the map home,
  vote buttons hide for 5 minutes, house popups and saved lines list today's schedule.
- Next: Phase 5 (deploy, read limits, beta) after the user approves a plan.

## Phase 3 (plan approved 2026-12-13, built, merged into `main`)
Plan: [phase-3-plan.md](phase-3-plan.md); product rules: [decisions.md](decisions.md).
- Step 0 done: contracts, settings and pure rules in `packages/shared/src/report-*.ts` and
  `geo.ts`; `PlaceCategory` has "other", `Place.source` has "user". 227 tests, type check pass.
- Step 2 done (Opus subagent): `GET`/`POST /api/reports`, limits, cleanup (`src/cron.ts`), new
  tables. New CREATE statements were applied to the local D1. `POST /api/places` is step 5: add
  rate action "place", ids like `user:<uuid>`. Limit checks can be slightly exceeded by parallel
  requests (accepted for the beta).
- Step 1 done (Opus subagent): `useReportOverrides(map, feed, groups, now)` in
  `features/map/use-report-overrides.ts`, not yet wired in. Checked in headless Edge at 375px
  with a made-up feed; not on a phone. Cost with many reports on a slow phone: up to ~140 ms.
- Changed after step 1: an override ends when its second report turns 60 minutes old, not the
  newest (the plan said both; the stricter one was kept).
- Step 3 done (Opus subagent): report feed and sending in `apps/web/src/state/`, texts in
  `app/report-text.ts`, building popup, lone rings, places use reports. 329 tests pass; checked
  in headless Edge at 375px against the local Worker.
- Step 4 done (Sonnet subagent): socket buttons in the place popup, reporting from a saved line,
  reports in the nearest list and address results. 336 tests pass; checked in headless Edge.
  No socket buttons on nearest-list items (too cluttered).
- Step 5 done (Sonnet subagent): `POST /api/places`, «+ Додати місце» inside «Де зарядитись»,
  `npm run places` to list and delete ([running.md](running.md)). 391 tests pass. Choices to
  confirm: 15 places a day per IP; allowed area is the import box (includes some suburbs).
- Step 6 done: Opus review and two-profile check passed. Fixed: IPv6 limited per /64, no salt
  write on refused requests, "unknown" reports cannot recolour a building with subqueues, one set
  of category names. Accepted: per-IP caps reset at Kyiv midnight; refused writes are not counted.
  A saved-line report publishes the house nearest the reporter: the user kept this (2026-12-14).
- Step 7 passed (user, 2026-12-14): phone test over a temporary tunnel; ports 8787 and 8788
  are no longer listening. Left in the local D1: one "power off" row in `reports` (id 1), no
  user places. Next: before the beta, see "Carried forward" (rate limits, map file size).
- The other session's old tunnel and servers were stopped.
- Known gap: a switch at midnight that only yesterday's schedule shows does not drop older reports.

## Redesign (done, merged into `main`)
Plan approved 2026-12-13: [redesign-plan.md](redesign-plan.md). Phase 2 is committed on `phase-1`
(the "uncommitted" notes below are old).
- Step 1 passed: 2659 blocks, 1029 with matched buildings; at 60%, 7% of those stay uncoloured.
- `data/roads.json` downloaded (Overpass); `shapely` installed in `.venv`.
- Steps 2 to 4 done. Added after the first browser look: small or thin blocks with no matched
  buildings take their neighbour's colour (`zones/absorb.py`), else islands clutter the map.
- Tests pass (208 Vitest, 71 Python), build works. Checked in headless Edge at 390px and 320px
  with a made-up schedule: zones, buildings, panels, offline start. The app's Browser pane drew
  no frames while the session had no window.
- Not checked: the user's own phone, the zone-to-building fade mid-way.
- Step 5 review (Opus) done; its two findings (popup under the top controls, no OSM credit offline
  at zone zoom) are fixed. Redesign is complete and committed on `redesign`.

## Picked-place ring (2026-12-13, committed on `redesign`)
«На карті» in «Де зарядитись» now draws a ring around the point until the next map tap
(`features/map/use-highlight-marker.ts`). Type check, 208 Vitest tests and build pass; checked
in the browser pane at 375px. The pulse was off there (reduced motion), so it is unseen.

## Empty zones in large mixed blocks (2026-12-13, fixed and committed)
A 295 ha block around the Znesinnia park was blank: no subqueue had 60%. `zones/split.py` now
colours the ground around houses in the 27 such blocks of 5 ha or more; `zones/output.py` snaps
polygons to the grid so narrow pieces stay valid. `data/out/zones.geojson` is regenerated (about
300 to 720 KiB). 74 Python and 208 Vitest tests and the build pass.

## State
- Imports, Worker and shared rules: see [running.md](running.md). 190 Vitest and 56 Python tests
  pass, type check clean. Nothing is deployed.
- Results: [data-sources.md](data-sources.md). Phase 0 probe passed and was deleted.
- An Opus review ran; its parser, stale-data, schedule-overwrite, street-id and PDF-order
  findings are fixed.

## Carried forward
- D1 free reads and rate limits: rate limits are still to do before the beta.
- `buildings.geojson` (15 MB) is downloaded twice on first visit and again after each import.
  Check that Cloudflare compresses it; vector tiles would be the longer-term answer.

## Rules learned
- LOE's live address lookup blocks bulk use with a bot check. Never call or work around it.
- svitlolviv.org already maps power, so charging places lead ([decisions.md](decisions.md)).

## Not verified
- LOE's permission for any reuse, including the PDF. The user decided not to ask (2026-12-15).
- Several outage intervals on one line, and a published tomorrow schedule, never seen live.
- Phase 2: the update-on-next-start behaviour and the location retry.

## Phase 2 (plan approved 2026-12-13)
Rules and steps are in [phase-2-plan.md](phase-2-plan.md). User's decisions beyond the plan:
- An ultra-small beta runs on LOE data before LOE is asked, to learn whether it is worth their
  time (confirmed 2026-12-13). Superseded 2026-12-15: LOE is not asked.
- The beta waits for the finished product: 7 testers across Lviv (confirmed 2026-12-13).

All steps are done, uncommitted unless `git log` says otherwise. Checked in the browser at phone size: map, popups,
address search, nearest list, saved lines, opening with the server stopped.
- The web app must be built (`npm run build -w @svitlomap/web`) before the Worker will start.
- Sweet shops with possible seating ("Пампулі", "Майстерня Пончиків Львів", "Лігумінка") stay
  dropped (user, 2026-12-13).

## Phone test (step 7): passed 2026-12-13
The user reports everything worked on their phone. Tunnel, filter and local server are stopped.
Phase 2 is done; Phase 3 is not planned or approved.
- For another test: never tunnel `wrangler dev` directly, `/cdn-cgi/explorer` exposes the
  database; put a GET-only path allowlist in front of it.
- `cloudflared` also runs as the user's own Windows service; leave that alone.
