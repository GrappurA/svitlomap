# Next features (round 8), drafted 2026-12-19

Status: **features 4 and 6 built 2026-12-19 (committed on `ux-fixes`, not deployed, not pushed).** One feature at a time.

## The five requests (user, 2026-12-19)
1. Location permission once: the app asks again from time to time.
2. Several cities: on opening, find the phone and open the nearest supported town; if location is
   refused, a city picker opens. The same picker, kept low-key, changes the city later.
3. Add Вінниця and Стрижавка (Vinnytsia oblast).
4. Keep data longer offline: a tester opened the app offline the next day and saw everything as
   unknown. Keep the last data until new data arrives, with a "may be out of date" badge.
5. Faster loading: load the whole map, or only the current city plus about 10 km?

6. Support button (user, 2026-12-19): «buy me a coffee». Questions open, see below.

## Proposed order
4 → 1 → 5 → 2 → 3. Items 4 and 1 are small and self-contained. 5 (per-city files) is the
groundwork 2 needs, and 3 needs 2 plus a new data source.

## What the code does today
- **4:** `state/use-schedule.ts` shows a stored schedule only for its own date
  (`answer.date === date`). After midnight, with no stored tomorrow, today's groups are `null`, so
  every building turns grey. Buildings, zones and places are already kept offline by the service
  worker; only the schedule is missing. `ScheduleBar` already shows «офлайн» and «дані можуть бути
  застарілими».
- **1:** `features/places/use-location.ts` asks on opening «Де зарядитись» if there is no point yet;
  «Де я» asks on each tap; reports ask each time (`state/phone-position.ts`). Nothing is
  remembered between visits. The browser or iOS controls the permission prompt, not the app.
- **5:** first visit is about 4 MB compressed (buildings 0.8 + 1.3 MB, zones 0.9 MB, JS 0.4 MB),
  saved for offline after that.

## Decided (user, 2026-12-19)
- Order: 4 → 6 → 1 → 5 → 2 → 3 (6, the support button, added later the same day).
- Grill each feature before its plan.
- **4, old schedule:** colour the map with the last known day's hours, with a clearly visible
  warning badge (red or another loud colour) naming the date of those hours.
- **4, max age:** up to 3 days old; older than that falls back to unknown (grey). Counted in Kyiv
  calendar days: on the 19th the 16th-18th are shown, the 15th is not.
- **4, where:** old hours apply everywhere today's schedule is used (map, zones, «Де зарядитись»,
  saved lines and countdowns, popups).
- **4, banner:** the top status line becomes a red/orange banner naming the hours' date (plus
  «офлайн» when offline). It cannot be closed while old hours are shown.
- **4, trigger:** no schedule for today, online or offline (also when LOE has not published yet).
- **4, time shown:** the time LOE itself updated the schedule (`sourceUpdatedAt`, LOE's «станом на»),
  not when our Worker last checked (`fetchedAt`). Wording stays «Оновлено о 14:20», plus the date
  when it is not today («Оновлено 18 груд. о 14:20»). Always shown, not only with old hours. If LOE
  gave no time, the same wording uses our check time.
- **4, tags:** with old hours, saved-line cards and building/place popups get a small orange tag
  «за графіком 18.12»; «Де зарядитись» gets one orange line at the top. Countdowns stay.
- **4, «Завтра»:** while today has no schedule, it shows «ще не опубліковано» (no guessing).
- **4, stale check:** today's hours with an old last check keep the current mild bold warning;
  red/orange is only for hours from another day.
- **4, reports:** unchanged, they still recolour buildings on top of old hours.

- **4:** summary confirmed by the user 2026-12-19 («yes to all»).
- **6, support button:** a monobank jar («банка»), no Buy Me a Coffee for now. Only in «Про
  застосунок». A plain link, no widget script. Built right after feature 4. The user sends the
  jar link later.

## Plan, feature 4: last known schedule offline (approved 2026-12-19)
Web app only: no Worker, database or service worker change. I build it myself, no subagent (about
eight small files, all under 115 lines).

1. **Keep the last known hours apart** (`state/last-hours-store.ts`, new). Each answer that has
   hours (today's, or a published tomorrow) also saves `{ date, groups, sourceUpdatedAt,
   fetchedAt }` under its own key, newest date wins. Why apart: today `mergeAnswer` replaces the
   stored answer with the server's when the server's is for a newer day, even if it has no hours,
   so the old hours would be lost exactly when they are needed.
2. **Pick the hours for today** (`state/hours-for-today.ts`, new, pure). Today's hours if known
   (as now, including a stored tomorrow that became today); otherwise the last known hours if their
   date is 1-3 Kyiv days before today; otherwise none. Returns `{ groups, hoursDate, updatedAt }`;
   `hoursDate` is null when the hours are today's.
3. **`use-schedule.ts`** returns `hoursDate` and `updatedAt` beside `groups`. `tomorrow` stays as
   it is: with no hours for today it is null, so «Завтра» keeps «ще не опубліковано».
4. **Status line** (`ScheduleBar.tsx`, text in a new `app/schedule-bar-text.ts`, pure):
   «Оновлено о 14:20» from LOE's time, «Оновлено 18 груд. о 14:20» when not today, our check time
   when LOE gave none. With `hoursDate`: a red/orange banner «⚠ Графік за 18 грудня — може не
   збігатися з сьогоднішнім», plus « · офлайн». No close button. The mild «дані можуть бути
   застарілими» stays only for today's hours.
5. **Orange tag «за графіком 18.12»** (`app/OldHoursTag.tsx`, new) in saved-line cards
   (`LineCard` via `SavedLines`), building and place popups (`BuildingPopup`, `PlacePopup` via
   `MapView`) and address results (`AddressResult`). One orange line at the top of «Де зарядитись»
   (`NearestSheet`). `App.tsx` passes `hoursDate` next to `groups`; features keep not importing
   each other.
6. **Tests** (Vitest): the picker (today wins; 1, 3 and 4 days old; tomorrow saved as last known;
   a newer empty answer does not erase old hours; Kyiv midnight), the status-line text (LOE time,
   other day, no LOE time, offline, banner), and the tag. Then type check and build.
7. **Check in the Browser pane** on the dev server at 375 px: put a schedule two days old in
   storage and block `/api/schedule`: map coloured, banner, tags, «Завтра» empty. Then four days
   old: grey and «Графік на сьогодні невідомий». Then a normal day: no banner, LOE's time.
8. **Commit** on `ux-fixes`; update the handoff. **Deploy only on your go**, from a clean tree as
   before.

Not covered: a phone that never opened the app online has nothing saved and stays grey.

## Plan, feature 6: support button (approved 2026-12-19)
1. `features/about/about-text.ts`: `SUPPORT_URL` (empty for now) and the text, e.g. «Проєкт
   безкоштовний і без реклами. Якщо він вам допоміг, можна підтримати:» and a button
   «☕ Підтримати на банку».
2. `AboutSheet.tsx`: the line and button, a plain link opening in a new tab
   (`rel="noopener noreferrer"`). While `SUPPORT_URL` is empty, nothing is shown, so it can be
   built and deployed before the link exists.
3. A test that it is hidden without a link and shown with one; check «Про застосунок» in the
   Browser pane. When the link arrives: set it, rebuild, deploy on your go.

## Result, features 4 and 6 (built 2026-12-19)
Built as planned, web app only. New: `state/last-hours-store.ts`, `state/hours-for-today.ts`,
`app/schedule-bar-text.ts`, `app/OldHoursTag.tsx`, `test/last-hours.test.ts`. Changed: `use-schedule.ts`
(also returns `hoursDate`, `updatedAt`, `today`), `ScheduleBar`, `App`, `contracts.ts` (optional
`hoursDate`), `SavedLines`/`LineCard`, `MapView`/`BuildingPopup`/`PlacePopup`, `NearestSheet`,
`AddressResult`, `about-text.ts` (`SUPPORT_URL`, `supportLink`), `AboutSheet`, CSS.
- Checked: 706 Vitest tests, type check and build pass. Browser pane at 375 px on the local Worker (its
  D1 had no schedule for today, which is the "LOE has not published" case): a 2-day-old schedule gave the
  orange banner «Графік за 17 грудня…», «Оновлено 17 груд. о 14:20», the orange tag «за графіком 17.12»
  on a saved line, coloured zones and «Графік на завтра ще не опубліковано»; 4 days old gave
  «Графік на сьогодні невідомий» with no banner; today's schedule gave «Оновлено о 07:05», no banner.
- Not checked: `/api/schedule` actually blocked (the banner's « · офлайн» is covered by unit tests only),
  the tags in building/place popups and «Де зарядитись» (code reviewed, tests cover the text), the
  support button shown (hidden while `SUPPORT_URL` is empty; tested as a function), a real phone.
- Known edge: the kept hours hold one day, the newest. If tomorrow's schedule is saved and today's
  has none, hours of days before it are no longer kept.
- Support link: the user sent the jar link 2026-12-19; `SUPPORT_URL` is now
  https://send.monobank.ua/jar/APv9NzLv6b, so the button shows in «Про застосунок». Deploy on the user's go.
