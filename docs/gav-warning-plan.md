# Plan: ГАВ warning (Львів, Полтава) and Хмельницький outages by house

**Approved** by the user 2026-12-26 («Build»). Approves building, not a deploy, a commit to main or a push.
Branch `claude/gav-warning-da8dce`, on top of `claude/vinnytsia-outages`.
Why: the app shows only ГПВ; `docs/hidden-outages-found.md` (main folder, untracked) lists outages it missed.

## A. ГАВ warning
- Source: the companies' public Telegram previews, `t.me/s/poltavaOE` and `t.me/s/lvivoblenergo` (`t.me` has no `robots.txt`).
- `packages/shared`: pure reader of the preview page and pure rules (`gav-posts.ts`, `gav-rules.ts`). State per city, per kind (ГАВ, СГАВ): since, groups or count if stated, source post, expiry.
- A warning starts on a notice of the company's usual wording, ends on «скасовано» for everything, and expires 8 hours after its last post.
- Partial cancellation is not the end. Львів: a notice about part of the region warns nothing.
- Worker: one fetch per city in its own 10-minute run; a failed or unreadable page changes nothing. Table `city_alerts` (migration `0010`, additive). `GET /api/gav?city=`.
- App: a banner in that city with the start time and a link to the post; nothing when the copy is over an hour old. No map colours, no pushes, no word on which houses are off.

## B. Хмельницький outages by house
- `POST hoe.com.ua/shutdown/eventlist`, emergency and planned, `RemId` 21, in the `7-59/10` run. The page is hashed; it is parsed and matched only when it changed.
- Failure (keeps the old copy): any answer that is neither a table for this РЕМ nor «Відключень не знайдено».
- Reuses Вінниця's table `city_outages`, `GET /api/outages` and the app's notes; the matching moves to `apps/worker/src/outages/`, shared by both cities.
- Exact data only: rows of «м. Хмельницький» (and our villages of its громада); an uncertain street or house number is left out.

## Steps
1. ГАВ parser and rules, replay of Полтава since 2026-10-01.
2. ГАВ Worker job, table, route.
3. Хмельницький reader and shared matching.
4. App: banner, notice source per city.
5. Tests, types, build, dry-run, local run at 375 px. Commit.

No subagents: the pieces share files and are small.

## Update 2026-12-27: A and B are LIVE, C is built
**Live: `bec1d61b-dd4b-46d7-964b-69b86522946a`** (10:05, commit `57a8911`, migrations `0009` and `0010` applied, map files unchanged). Checked live: `/api/gav`
for Львів and Полтава and `/api/outages` for Хмельницький and Вінниця are fresh. **Rollback**, in `apps/worker`: `npx wrangler rollback cca077d7-b376-46b1-87a6-988c6d8c6da6`.
Not checked: a real phone, CPU on Cloudflare, a real ГАВ since the deploy.

**Хмельницький shows only part of the listed houses.** Planned list of 27.12 09:00 (works of 28.12), against `data/seed`: in the city 670 of 2,474 (27%) have a map
position and are shown; 1,657 are known but have no position, 112 are on streets not matched, 35 are unknown. Live: 773 points with the villages.
Of all its 30,843 houses 13,592 have a position. A house without one gets no note in the search result either.

## C. Львів outages by house (APPROVED 2026-12-27, BUILT and tested here, NOT deployed, not committed)
Why: on 27.12 from 07:30 LOE listed 58 houses on 10 streets; the app showed none, and LOE published no hourly schedule for that day.
- `apps/worker/src/loe/`: reads `power-api.loe.lviv.ua/api/pw_accidents` for Львів (693) and Оброшине (781) in the `*/10` run, every page of 30 rows, at most 15
  pages each; stored in `city_outages`. Any failure keeps the old copy, which the app drops after an hour. `city-watch.ts`: one failed read no longer stops the next.
- Kinds, from the script of LOE's page: `typeOff` 0 planned, 1 emergency, 2 switching («Оперативні перемикання», a new kind), 30 possible emergency (left out);
  `switchSubReason` 1 ГАВ and 3 СГАВ are shown, 2 is the hourly schedule (left out).
- LOE repeats rows and changes their ids at each refresh, so rows are joined by kind and times.
- Names must be equal, initials too: our names come from LOE's list. All but one of our Львів streets with placed houses are found on its site.
- Checked: 1,227 tests, types, dry run, the real list read by a local Worker; the 11 saved answers replayed (49 of the 58 houses shown, 9 have no map position);
  the search note and red dots at 375 px. 23,496 of our 27,816 Львів houses have a position.
- Not checked: a real phone, kinds other than emergency on real rows, a list longer than one page on real rows, CPU on Cloudflare.
- LOE's list was empty again from about 10:06, before the promised 10:30: taken as «power is back».

**Deploy of C:** `npm test`, `npm run typecheck`, `npm run build -w @svitlomap/web`, map files equal to live, `npx wrangler deploy` in `apps/worker`. No migration.
Then `/api/outages?city=lviv` is fresh after the next `*/10` run. Rollback: `npx wrangler rollback bec1d61b-dd4b-46d7-964b-69b86522946a`.

## Status, 2026-12-26: built and tested here, NOT deployed
1,202 tests, types, web build (all 5 cities' map files equal the live ones), `wrangler deploy --dry-run`. In a local Worker: the three city runs
read the real pages; with test rows, the Полтава banner and a Хмельницький notice were seen in the app at 375 px.
CPU on this PC: a channel page 0.2-4 ms, a 166-row Хмельницький list 3 ms (read only when it changed).

**Not checked:** a real phone; CPU and subrequests on Cloudflare; a Хмельницький row of the city itself (the city had none: tested on other
districts' answers).

## Limits
- Telegram does not carry every notice. Against the company's site: 3.11 at night (two ГАВ) and 7.11 06:28 (СГАВ) had no post.
- A warning with no end post stays 8 hours, also if the cuts stopped sooner.
- Львів: a warning needs a notice that names Львів and the region. On 15.10.2025 the start was a notice about all of Ukraine, so that evening
  would have had none. An edited post whose «UPD» says something we do not know about the cuts warns nothing.
- Хмельницький names: the rules match 98% of the 23,407 city house rows of the company's household list; 24 streets stay out as uncertain.
  House numbers that are ranges or unclear are left out; rows of villages outside Хмельницька громада too.

## Replay of Полтава, every post since 2026-10-01 (Kyiv time)
Checked by eye. «Expires»: 8 hours after the last post. Львів is below.

| From | To | Kind | Posts |
|---|---|---|---|
| 07.10 19:31 | no end; expires 08.10 03:43 | ГАВ | 4346 |
| 08.10 16:25 | 08.10 16:44 | ГАВ | 4353, 4354 |
| 11.10 09:50 | 11.10 10:30 | ГАВ | 4359, 4360 |
| 16.10 19:23 | no end; expires 17.10 04:10 | СГАВ | 4387 |
| 02.11 07:34 | 02.11 9:58 | ГАВ | 4446, 4447, 4449, 4450 |
| 02.11 11:11 | 02.11 14:05 | ГАВ | 4453, 4454, 4456 |
| 03.11 14:50 | no end; expires 03.11 22:59 | ГАВ | 4467 |
| 03.11 15:19 | no end; expires 03.11 23:30 | СГАВ | 4468 |
| 05.11 09:11 | no end; expires 05.11 17:51 | ГАВ | 4479 |
| 05.11 16:47 | no end; expires 06.11 02:09 | ГАВ | 4483 |
| 06.11 12:11 | 06.11 12:41 | ГАВ | 4488, 4489 |
| 07.11 06:09 | 07.11 6:50 | ГАВ | 4491, 4492 |
| 08.11 08:30 | 08.11 11:23 | ГАВ | 4497, 4498, 4499, 4500 |
| 08.11 14:11 | no end; expires 08.11 22:15 | ГАВ | 4501 |
| 09.11 09:44 | 09.11 15:14 | ГАВ | 4504, 4506, 4509, 4511 |
| 09.11 17:50 | 09.11 18:45 | ГАВ | 4512, 4513 |
| 10.11 09:09 | 10.11 10:52 | ГАВ | 4515, 4517 |
| 10.11 12:24 | no end; expires 11.11 05:06 | ГАВ | 4520, 4522, 4523, 4524, 4526 |
| 15.11 16:50 | 15.11 19:09 | ГАВ | 4544, 4546 |
| 16.11 08:54 | 16.11 12:27 | ГАВ | 4548, 4550 |
| 16.11 17:02 | 16.11 21:07 | СГАВ | 4554, 4556, 4557 |
| 16.11 18:39 | 16.11 21:35 | ГАВ | 4555, 4557, 4558 |
| 17.11 06:17 | 17.11 12:17 | ГАВ | 4560, 4568, 4570 |
| 18.11 08:05 | 18.11 11:55 | ГАВ | 4573, 4578, 4579 |
| 19.11 05:43 | no end; expires 19.11 16:22 | ГАВ | 4581, 4583 |
| 20.11 09:25 | 20.11 10:03 | ГАВ | 4586, 4588 |
| 22.11 17:21 | 22.11 18:26 | ГАВ | 4595, 4596 |
| 30.11 09:24 | 30.11 11:11 | ГАВ | 4628, 4630 |
| 30.11 16:36 | 30.11 18:32 | СГАВ | 4632, 4633 |
| 30.11 16:03 | 30.11 20:20 | ГАВ | 4631, 4635, 4636 |
| 04.12 13:19 | 04.12 15:34 | ГАВ | 4653, 4654 |
| 08.12 10:20 | 08.12 17:04 | ГАВ | 4670, 4672, 4674 |
| 09.12 07:50 | 09.12 11:31 | ГАВ | 4679, 4682 |
| 09.12 13:32 | 09.12 17:11 | ГАВ | 4683, 4684 |
| 10.12 07:48 | 10.12 10:13 | ГАВ | 4686, 4687 |
| 10.12 16:40 | 10.12 17:49 | ГАВ | 4689, 4690 |
| 23.12 08:40 | 23.12 10:10 | ГАВ | 4734, 4737 |

## Replay of Львів (Kyiv time)
Every post of the channel's searches `?q=ГАВ` and `?q=аварійних відключень` since September 2025, plus the older pages read while building
(101 posts; the searches alone miss 2719). Real cancellations: 2694 (16.10.2025), 2772 (23.12.2025) and 2881 (08.02.2026).

| From | To | Posts |
|---|---|---|
| 16.10.2025 18:30 | 16.10.2025 22:28 | 2689, 2690, 2691, 2692, 2694 |
| 19.11.2025 08:35 | no end; expires 19.11.2025 16:35 | 2719 |
| 20.11.2026 07:44 | no end; expires 20.11.2026 15:44 | 3023 |

2772 and 2881 are edited: only their cancelled form is left, so the replay shows no period. Live, the warning starts from the first form and the
edit ends it. No warning from 2831 (northern districts), 2832 (Шептицький район) or the breakdowns 2914, 3002, 3003.

## Deploy of A and B (DONE 2026-12-27, kept for the record; versions below are old)
The live Worker is `7ca1bb69-da51-4656-957b-877fc7bcfe69` (2026-12-26 21:09, commit `22ddf35`). This branch holds it, and everything live before it
(«Мої місця» by city, empty schedule, unpublished days), plus the Вінниця fetcher's side (`98f1ea4`..`7d93392`). With it the Worker stops asking VOE
(refused anyway) and Вінниця's list is filled only by the fetcher, which stays off until `OUTAGES_KEY` is set (not part of this deploy).
First check that no newer version is live (`npx wrangler deployments list`) and that `claude/vinnytsia-outages` has no new commit.
1. In the project root: `data/out` present, then `npm test`, `npm run typecheck`, `npm run build -w @svitlomap/web`; map files must equal the live ones.
2. In `apps/worker`: `npx wrangler d1 migrations apply svitlomap --remote` (`0009` and `0010` show as pending: `0009` was loaded with `execute --file`.
   Both are `CREATE TABLE IF NOT EXISTS`, so applying them is harmless; `0010` is the new table).
3. `npx wrangler deploy`
4. After the next runs (10 minutes): `/api/gav?city=lviv` and `?city=poltava`, `/api/outages?city=khmelnytskyi` each have a fresh `fetchedAt`;
   hours of all 5 cities answer; the logs show no `city watch` error and no `exceededCpu`.

**Rollback**, in `apps/worker`: `npx wrangler rollback 7ca1bb69-da51-4656-957b-877fc7bcfe69`. The new table can stay.
