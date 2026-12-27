# Plan: no false «no outages» in the Світлобот cities (BUILT and LIVE 2026-12-25)

**Problem.** At 00:01 Світлобот fills an unpublished day with zeros, and we show that as «no outages». Cities: Вінниця, Івано-Франківськ
(public), Хмельницький, Полтава (hidden).

**Goal.** Such a day reads «no schedule for today yet», on the map, in the cards and in pushes. Hours published later appear in the next run.

## Result, 2026-12-25 (steps 1-6 built)
Branch `claude/unpublished-hours`, worktree `.claude/worktrees/suspicious-cerf-d3f08c`, from `7332af8`. Commit `6d22bf1`, not pushed. No migration.
**Deployed 2026-12-25 14:23 Kyiv** as Worker version `ab93c438-c635-452d-9a18-de6ffbcbab4f`, on the user's go; app code only. Zeros stored for 25.12 stay until midnight.
- **Correction to the history below:** Вінниця 21.12 did have hours before midnight: 6 of 12 підчерги from 19:53 on 20.12, withdrawn at 23:42, zeros at
  00:01. The rule as approved let that day through. **So the rule is stricter: a WHOLE stored schedule (all 12 known) is needed.** The stored half is
  kept but no longer marked as just checked, so it reads as old after an hour. It equalled the hours published at 04:11.
- **Replay** of Світлобот's whole public history, 14-25.12, 4 cities, through the real job in 10-minute steps: all 8 days read as not published, the other
  40 did not change, cancellations stay «no outages», no owner emails. Vinnytsia's hours came at 16:25, 00:45, 04:15, 01:25 and 00:25.
- **So the new push would have gone out on 1 of those 5 days (19.12).** The others came at night, when pushes are dropped, as before.
- **Pushes:** `alerts/first-hours.ts`. The stored record tells «not published» from «our copy is stale», so a night of failed reads sends no false
  push. When another line's hours change in the same run, both share one «Графік на сьогодні змінено». The push has its own tag in new app copies.
- **Checked:** 1,116 tests, types, web build, `wrangler deploy --dry-run`; map data equals the live files; the app at 375 px with and without
  yesterday's hours. **Not checked:** a real phone, a real push, CPU on Cloudflare.
- `schedule-push.test.ts` «goes out in quiet hours…» fails now and then on the order of two pushes; it did so before these changes too.
- **Proven live 2026-12-26, 00:23-00:35 Kyiv** (version `b7143696`, which holds this code): Вінниця and Івано-Франківськ had zeros in all 12 files; the API gave
  `groups: null`, `notPublished: true`, nothing was stored for 26.12, `last_error` `empty`, `fail_count` 0. Хмельницький and Полтава had real outages, shown as in the files.
  Not seen yet: the app's own text on a phone, and the first-hours push.

## What the history shows
Світлобот's public files, all 12 підчерги, just before and after each midnight, 14-25.12, 4 cities, 48 city-days:

- 8 days were all zeros after midnight. **None of the 8 had hours before midnight.**
- **All 5 of them in Вінниця (19, 20, 21, 23, 25.12) had outages in the files later the same day**, so our «no outages» was wrong each time.
- The other 3: Івано-Франківськ 24 and 25.12, Хмельницький 25.12. Nothing was published for them so far.
- The other 40 days had hours before midnight, or real outages just after it. The rule below leaves all 40 alone.
- The file's time is no use: on 20.12 Вінниця's zeros were stamped 00:01 that same day. So the rule in the first draft (a stamp before today) is dropped.

## The rule
**All 12 підчерги empty for today counts as «no outages» only if we already hold a schedule for that day.** Otherwise the day is not published.
- Outages cancelled during the day stay «no outages», as now: the day was already stored.
- A day with outages in some підчерги is stored as now, with the others at «no outages».
- **Price:** a day the company really announced as free of outages also reads «no schedule yet», if Світлобот sent only empty values for it.
  Its files do not tell the two apart. For Івано-Франківськ the company's own feed could, if we switch to it later.

## Steps
1. **Worker, hours** (`svitlobot/hours-job.ts`, a small pure check beside it): apply the rule; do not store the zeros; save the reason `empty` for the run.
   It is not a failure: no owner email, and the ETags still work, so quiet runs stay cheap.
2. **API** (`routes/schedule.ts`): `notPublished` for every city, not only Lviv. No migration and no new field.
3. **App** (`schedule-bar-text.ts`, `city-texts.ts`): Lviv keeps its line. The other cities say
   **«Графіка на сьогодні ще немає · Джерело: Світлобот»**. Phones that hold an earlier day's hours show them with the usual orange warning, as in Lviv.
4. **Pushes** (`alerts/schedule-due.ts`). Needed, or the fix makes things worse:
   - Now, zeros turning into outages sends «Графік на сьогодні змінено». After step 1 the day goes from unknown to known, which the rules
     skip on purpose, so only the 30-minute warning would be left.
   - New: when a saved line goes from unknown to known with outages still ahead, 07:00-23:00, send one «Графік на сьогодні» push. Once a day per phone.
     It reuses the existing message type, so phones with an older app copy understand it.
   - Also covers Lviv, which has this gap live now.
   - The push just after midnight can no longer say «no outages» for an unpublished day.
5. **Tests:** the 8 real days and a sample of the 40; cancelled during the day; hours arriving at noon; an evening with failed runs; no owner email;
   the push once, not at night, not for a newly saved line; Lviv unchanged except for the new push.
6. **Check:** all tests, types, web build, `wrangler deploy --dry-run`, the app at 375 px with an unpublished day.
7. **Deploy: a separate yes.** It works from the next midnight: zeros already stored for the current day stay until then.

## Where
A new worktree and branch from `claude/places-by-city` (`7332af8`), which holds everything live. Not this folder (Чернівці is on hold in it).
Built map data must equal the live files before a deploy. Rollback: `npx wrangler rollback 5e728e72-02ba-45c0-a4c0-9c52e9379a12` in `apps/worker`.
No subagents: small, linked changes.

## Side effect
The comparison job reads the stored copy, so such days will show as «neither source» instead of «one missing» in `oeif_compare`. Read results across the deploy with that in mind.

## Not in this plan
Switching Івано-Франківськ to the company's feed; guessing hours from other sites; Чернівці (its code should get the same rule when it resumes).

## Not checked
Whether anyone got a false «no outages» push. How Світлобот behaved before 14.12.
