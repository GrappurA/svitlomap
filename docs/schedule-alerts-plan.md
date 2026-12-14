# Schedule alerts: tomorrow's schedule, warnings, changes (approved 2026-12-15)

Grilled with the user 2026-12-14/15; every rule below is the user's answer or a recommendation
they accepted. Started as "show tomorrow's outages" and grew into schedule-based pushes.

**Done when:** a phone with «Сповіщати» on gets, from LOE's real schedule, a tomorrow push, a
warning before an outage, and (if LOE revises) a change push; «Мої лінії» shows «Завтра».

## What already exists
- The cron (every 10 minutes) already fetches LOE item 256 ("tomorrow") and stores it in
  `schedules` under tomorrow's date (`apps/worker/src/schedule/update.ts`). Nothing reads it.
- `GET /api/schedule` answers today only; the app keeps one answer in localStorage
  (`state/schedule-store.ts`).
- Return alerts (Phase 4): `alerts` table per device and saved line, `push/send.ts`,
  `public/push-handler.js` reads line names from Cache Storage.
- Seen live 2026-12-15 (step 0): item 256 carried the 15th (LOE "as of" 22:51 on the 14th), parsed with all subqueues known, and was stored before midnight. Just after midnight item 238 still showed the 14th, so the cron logged "not today" while the stored copy from item 256 covered the new day.

## Rules
### Showing tomorrow
1. Only on saved lines. «Мої лінії» gets a «Сьогодні | Завтра» switch at the top; all cards
   change together. «Завтра» is disabled until LOE has published tomorrow.
2. On «Завтра» each card shows the whole day's periods (green and red dots). No report buttons,
   countdown or «Сповіщати» switch there.
3. Building popups, search results, the nearest list and the map stay today only.
4. The countdown looks into tomorrow, so an outage ending at 24:00 that continues shows its real
   end.
5. At midnight the stored tomorrow becomes today, so a phone offline over midnight still has it.

### Pushes
6. One switch per line, «Сповіщати», covers four kinds; its hint lists them:
   «світло повернулось · графік на завтра · за 30 хв до відключення · до котрої вимкнули».
   No per-kind toggles.
7. Lines without a mapped building (or with a hand-picked subqueue) get the switch too, for
   schedule pushes only; the hint says return alerts need a mapped building.
8. One push per phone per event, combining its lines; names are filled in on the phone.
   - **Tomorrow:** «Графік на завтра: Дім 08:00–12:00, 16:00–20:00 · Робота без відключень».
     Sent even when no line has outages («Завтра відключень не заплановано»).
     If LOE changes tomorrow and this phone's periods changed: «Графік на завтра змінено: …».
     At most 2 per date.
   - **Warning** (merges "in 30 min" and "until X"): «О 14:00 вимкнуть: Дім до 17:30 ·
     Робота до 16:00». Lines whose outages start at the same time share one push. Sent by the
     10-minute cron, so it arrives 20 to 30 minutes ahead; the text names the clock time.
   - **Today changed:** only when a period still ahead today was added, moved or removed for
     this phone's lines; lists the new remaining periods. At most 3 per day.
9. No second warning for an outage that was already warned and then moved; the change push
   covers it. A newly added outage gets its own warning.
10. Quiet hours 23:00 to 07:00 Kyiv: change pushes are not sent; what was not sent by 23:00 is
    dropped. Warnings go out at any hour. Exception (user, 2026-12-15, after LOE published at
    22:51): the first tomorrow push may still go out until 00:30. After midnight that day is
    today, so the push says «Графік на сьогодні»; the phone words it by its date when it arrives.
11. Expiry (push TTL): a warning expires when its outage starts; a tomorrow push at midnight; a
    today-changed push at the end of its first changed period.
12. Tapping a push opens «Мої лінії» on the day it is about (today or tomorrow).
13. No "new alert types" notice: the beta is not invited yet; new kinds start for everyone
    with the switch on.

### Limits
14. At most 30 pushes per cron run (Workers free plan: about 50 outgoing requests per run, 2 go
    to LOE); the rest go in later runs. The sender logs when it hits the cap. Enough for the
    7-tester beta; more users need the paid plan or a queue (recorded in
    [decisions.md](decisions.md) at step 0).

## Design
- **Shared** (`packages/shared/src/`)
  - `ScheduleAnswer` gains `tomorrow: { date, groups, sourceUpdatedAt } | null`; old copies
    read as "not published".
  - New `schedule-alert-rules.ts` (pure): a phone's periods per line for a day, a fingerprint
    of them, the remaining-today diff, warnings due in a window, quiet hours, TTLs.
  - `alert-types.ts`: message kinds `tomorrow`, `tomorrow_changed`, `warning`, `today_changed`
    next to `return`; each carries line ids and times only, never names.
- **Worker**
  - `getSchedule` returns today and tomorrow in one answer.
  - `alerts`: `lat`/`lon` become nullable (rule 7); the return sender skips rows without them.
    D1 cannot drop NOT NULL in place, so the table is rebuilt in a migration file.
  - New table `schedule_sent(device_hash, kind, key, fingerprint, sent_count, sent_at)`:
    key is the date for tomorrow and today-changed, `date|line|subqueue|start` for warnings.
  - New `alerts/schedule-push.ts`, run by the cron after `updateSchedules`: builds due
    messages per phone, claims them in `schedule_sent` (as the return sender claims), sends up to
    the cap, restores the claim if a push fails. 404/410 endpoints are deleted as today.
  - Cleanup deletes `schedule_sent` rows older than 2 days.
- **Web**
  - `use-schedule` keeps both days; the store rolls tomorrow into today when the date turns.
  - `SavedLines` gets the day switch; `LineCard` takes `day`; a whole-day `DayList` mode.
  - `return-countdown.ts` takes tomorrow's groups for the 24:00 case.
  - Alert switch allowed without a building; hint text per rule 6 and 7.
  - `push-handler.js` renders the new kinds with line names and opens the right day.

## Steps (branch `schedule-alerts`, cut from `round-6`, or from `main` once round 6 is merged)
| # | Work | Who |
|---|---|---|
| 0 | Record rule 14 in decisions.md; look at LOE item 256 when it is published and run the parser on it | main |
| 1 | Shared types and pure rules, with tests | main |
| 2 | Worker: schedule answer, `alerts` migration, `schedule_sent`, cron sender | Opus 5.5 medium (claims across cron runs, push failures, migration) |
| 3 | Web: day switch, whole-day list, countdown past midnight, rollover at midnight, switch without a building | Sonnet 5.5 medium (well-scoped UI) |
| 4 | Service worker: new kinds, names, tap target | Sonnet 5.5 medium |
| 5 | Local test with made-up schedules (tomorrow, change, outage in 25 minutes) and the cron triggered by hand | main |
| 6 | Review | Opus 5.5 medium |
| 7 | Deploy (applies the `alerts` migration live); the user's phone through one real LOE day | user |

Round 6 is already committed (`round-6`) and deployed. Its edge cache keeps `/api/schedule`
for its max-age, so tomorrow shows up in the app at most that long after the cron stores it.

## Not in this plan
Map view of tomorrow; «Завтра» in building popups (a «Завтра ›» link is easy later); per-kind
toggles; Telegram.
