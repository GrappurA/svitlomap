# Next features (round 8), drafted 2026-12-19

Status: **features 4, 6, 1 and 5 live; feature 2 built and committed, not deployed (2026-12-19); not pushed.** One feature at a time.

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

## Grill, feature 1: location permission once (in progress 2026-12-19)
Decided so far (user, 2026-12-19; anything the user does not mention counts as a yes):
- The user only uses the installed home-screen app (PWA), and it asks again there.
- The app cannot stop the phone's own popup for good; the goal is to ask the browser as rarely as
  possible and give clear help when the phone forgets.
- Keep the last position on the phone only (local storage, with its time); feature 2 reuses it.
- «Де я» keeps asking for a fresh position on each tap.
- Reports always ask for a fresh position; the saved one is never used for them.
- Help: a short note before the popup, plus steps for iPhone and Android **with pictures**, picked by
  phone, like the install guide.
- Fact found: Safari's permission check (`navigator.permissions`) is unreliable (it says "prompt"
  even when allowed or blocked), so "already allowed → refresh quietly" cannot be known on iPhone.
  Sources disagree whether an iPhone home-screen app remembers the permission at all.
- Round 2 (user, 2026-12-19): a saved position can be stale within 5 minutes when moving, so a long
  max age is out (open: how to stay fresh). Save every fresh position: one point and its time,
  overwritten, so storage does not grow. iPhone: **Settings → Privacy → Location Services → Safari
  Websites → «While Using the App» worked** on the user's phone (the Safari «аА» per-site setting was
  not needed). Pictures: the user's iPhone screenshots plus Android screenshots taken by me in the
  Android Studio emulator, both cropped and marked like the install guide. Help sheet `/location`
  (from the "blocked" message, a «Чому знову питає?» link, «Про застосунок») and a line always shown
  under the location button: yes.
- Round 3 (user, 2026-12-19), all yes: «Де зарядитись» uses a saved position under 5 minutes old,
  otherwise asks on opening as today (the iPhone setting is the fix for the popup); while waiting it
  shows the list from an older saved position with its age («Ваше місце 20 хв тому…»), and keeps it
  with the help link if the request is blocked or fails. While the list is open it follows the phone
  (`watchPosition`), re-sorting at most every 50 m, stopped on close. Guide: iPhone shows only
  Settings → Privacy & Security → Location Services (on) → Safari Websites → «While Using the App»;
  Android shows Chrome site settings → Location → Allow, and Settings → Apps → Chrome → Permissions →
  Location → only while using (emulator in Ukrainian). iPhone home-screen app only: a hint card
  shown once on first location use, «Щоб телефон не питав щоразу — налаштуйте один раз», closable,
  remembered. iPhone screenshots go to `docs/location-screenshots/` (gitignored, like the install
  guide's).
- Grill confirmed by the user 2026-12-19 («yes»). Plan below.

## Data check, feature 3: Вінниця + Стрижавка (2026-12-19, read-only)
Findings in [data-sources.md](data-sources.md) («Вінниця + Стрижавка»). Short: VOE publishes an address
list by subqueue (PDF, scripts can read it), but the **daily hours** are only behind a Cloudflare bot
check, in chat bots, or in a login cabinet. Without a readable hours source the towns would show
buildings with subqueues but no on/off hours. Open: which hours source (user to decide), then the
downloads (VOE PDF, city register, OSM buildings and places).

## Plan, feature 1: ask for location less (approved 2026-12-19)
Web app only: no Worker, database or service worker change. I build it myself, no subagent (small
files; the tricky part is the one hook, easier to keep in one head). Feature 2 later reuses step 1.

1. **Saved position** (`state/last-position.ts`, new): `{ lat, lon, at }` under one local-storage key,
   overwritten by every fresh fix. `phone-position.ts` (reports) and `use-location.ts` («Де я»,
   «Де зарядитись») save each fix they get. Never read for reports.
2. **What to start from** (`features/places/start-point.ts`, new, pure): saved under 5 minutes →
   use it, ask nothing; saved 5 min to 24 h old → show it while asking («Ваше місце 20 хв тому…»);
   older or none → ask only. *(The 24 h cap for showing an old point is my proposal: past a day it may
   be another town; say if you want another limit.)*
3. **`use-location.ts`**: on opening «Де зарядитись» with no chosen point, follow step 2. The old
   point is kept apart from the app's chosen point (only shown, never set as `origin`), so the fresh
   fix still replaces it; a point the user picks while waiting still wins. If the request is blocked
   or fails, the old point stays with its age and the help link.
4. **Follow while open** (`features/places/use-follow.ts`, new): after the sheet got a phone fix,
   `watchPosition` while «Де зарядитись» is open; move the point only after 50 m (distance helper
   from `nearest.ts`); stop on close. Not started when the sheet opened on an address or a map point.
5. **Help sheet** (`features/location-help/`: `LocationHelpSheet.tsx`, `location-help-text.ts`,
   `pictures/`, CSS): iPhone / Android switch picked by phone, like the install guide. iPhone: Settings
   → Конфіденційність і безпека → Служби локації (on) → Веб-сайти Safari → «Під час використання
   програми». Android: Chrome site setting Location → Дозволити, and Settings → Apps → Chrome →
   Дозволи → Місцезнаходження → лише під час використання (exact path read off the emulator). Shared
   link `/location` (`open-link.ts`, a `use-location-link.ts` like `use-install-link.ts`, new panel in
   `App.tsx`).
6. **Ways in**: the "blocked" message gets «Як дозволити» (in «Де зарядитись» and under «Де я»); a
   small «Чому знову питає?» link under «Моє місцезнаходження»; a line in «Про застосунок». A line
   always under that button: «Телефон може спитати дозвіл — оберіть «Дозволити»».
7. **iPhone hint, once** (`state/location-hint.ts` like `install-hint.ts`, `app/LocationHint.tsx`):
   only on an iPhone home-screen app, the first time any location request starts: a small card
   «Щоб телефон не питав щоразу — налаштуйте один раз» → opens the help sheet; a close button; never
   shown again after either.
8. **Pictures** (`scripts/location-guide/pictures.py`, like the install one): iPhone from your 5 shots
   in `docs/location-screenshots/` (gitignored); Android shots I take in the `Pixel_10a` emulator set
   to Ukrainian (`adb exec-out screencap`). Cropped, the tap ringed, English labels redrawn if any.
9. **Tests** (Vitest): saved position (save, read, broken storage), step 2 (4 min, 6 min, 25 h, none),
   follow (49 m no move, 51 m move), `/location` path, hint once and iPhone-home-screen only, help
   text per phone. Then type check and build.
10. **Check in the Browser pane** at 375 px with a faked position: open «Де зарядитись» with a 2-min
    saved point (no request), a 20-min one (old list with age, then fresh), blocked (old list, help
    link), `/location` on a faked iPhone and Android, the hint once on a faked iPhone home-screen app.
11. **Commit** on `ux-fixes`; update the handoff. **Deploy only on your go.**

Not covered: an iPhone that keeps «Запитувати» / «Ask» in Safari Websites still gets the popup when
the app asks; the guide is the fix. The pictures wait for your iPhone screenshots; the rest can be
built before them (the sheet shows text steps until the pictures exist).

## Result, feature 1 (built and LIVE 2026-12-19)
Built as planned, web app only. New: `state/last-position.ts`, `state/location-hint.ts`,
`features/places/start-point.ts`, `features/places/use-follow.ts`, `features/location-help/`
(sheet, texts, CSS, 5 Android pictures), `app/LocationHint.tsx`, `app/use-location-link.ts`,
`scripts/location-guide/pictures.py`, `test/location-once.test.ts`. Changed: `use-location.ts`,
`phone-position.ts`, `NearestSheet`, `LocateButton`, `MapButtons`, `App` (panel `location`),
`open-link.ts`, `contracts.ts`, `AboutSheet` + `about-text.ts` (a line, and a privacy line: the last
position stays on the phone), CSS (`link-button`, hint card).
- Android labels as read off the emulator (Android 17, Settings in Ukrainian): Налаштування →
  Додатки → Chrome → Дозволи → **Геодані** → «Дозволяти, лише коли додаток використовується».
  Raw shots in `docs/location-screenshots/android-*.png` (gitignored).
- Checked: 719 Vitest tests, type check, build. Browser pane at 375 px on the local Worker with a faked
  position: 2-min saved point → list, no request; 20-min → «Показано за вашим місцем 20 хв тому.
  Уточнюємо…», then the fresh point, following on, an 80 m move re-sorts, closing stops following;
  3 h old + blocked → old list, «Доступ … заборонено. Як дозволити» → guide (Android picked, pictures);
  `/location` opens the guide and the address goes back to `/`; faked iPhone home-screen app → hint
  card once, closing remembers it, the card opens the guide on iPhone; «Про застосунок» line opens it.
- iPhone pictures added 2026-12-19 from the user's 4 screenshots (`IMG_1763`-`IMG_1767.PNG`, iOS in
  Ukrainian): «Параметри» → «Приватність і безпека» → «Служби локації» (switch on) → «Вебсайти Safari» →
  «За використання програми», «Точна геопозиція» on. Cuts leave out the user's other apps. Checked
  in the Browser pane: 5 iPhone steps, all pictures load.
- **Live 2026-12-19 as Worker version `96017e00-4cb4-4159-b69f-fd75c0625a2e`** (commit `161f555`, on the
  user's go). Live checks: `/` and `sw.js` match the build, the main JS holds the new code, the guide
  pictures and `/location` answer 200, `/api/schedule` answers. Rollback: `npx wrangler rollback
  d5fd7176-2f04-4ce9-9bc5-7e96d99182b2` in `apps/worker`.
- Not checked: a real phone; the hint under a real iPhone.

## Hours source, feature 3 (user, 2026-12-19)
- VOE's own site stays blocked by Cloudflare (does not open even in the browser pane), so the user
  chose **svitlo.live/vinnitsya** for Вінниця + Стрижавка hours. Findings in
  [data-sources.md](data-sources.md) («Hours source chosen: svitlo.live»).
- Open questions before the plan: how often to read it (suggest every 10-15 min, not LOE's pace);
  credit line in «Про застосунок»; email svitlo.live to ask; what to show for hour cells when VOE
  uses quarter hours (whole hours only); «Оновлено о» uses our check time for these towns.

## Hours source, feature 3: Svitlobot only (user, 2026-12-19, replaces the svitlo.live backup)
svitlo.live returns 403 to the Worker and to GitHub's runners, so the comparison job is dropped and
Svitlobot is the only hours source, with no backup. Wind-down plan in
[vinnytsia-compare-plan.md](vinnytsia-compare-plan.md).

## Grill, feature 3: Вінниця + Стрижавка (round 1, user 2026-12-19)
- Order stays 4 → 6 → 1 → 5 → 2 → 3, but the import (VOE PDF parse, matching, zones) may be built
  ahead of 5 and 2; app changes for the towns wait for them.
- svitlo.live fails (down, new layout, stale): feature 4 rules (old hours up to 3 days, red banner,
  then grey) plus a Worker error log, **and a backup hours source** (to find).
- Read svitlo.live every 15 minutes with a user agent naming SvitloMap.
- Credit in «Про застосунок» (svitlo.live for hours, VOE for addresses). **No email** to svitlo.live.
- Hours shown as svitlo.live gives them, with a small note «погодинно, за даними svitlo.live».
- Стрижавка: each building takes the subqueue of the nearest named street within about 40 m;
  streets VOE lists under two subqueues count as «кілька черг» (user picks).
- Вінниця: same pipeline as Lviv (houses, then zones); measure coverage after the first import and
  decide on launch then.
- Places (OSM + Overture), reports, saved lines, change and schedule pushes: as in Lviv.
- User asked for more Вінниця data and sources (addresses, buildings) besides those found.

## Re-grill, feature 3: after the switch to Svitlobot (rounds 1-2, user 2026-12-19, done)
Replaces the svitlo.live answers in round 1 above where they differ (hours note, credit, cadence, backup).
- **Hours:** half hours exactly as Svitlobot gives them (off whole hour / first half / second half), in
  Lviv's hour strip; no «погодинно» note.
- **Source line under hours:** none (user: «no line»). Вінниця hours look like Lviv's; no exception.
- **Credit** in «Про застосунок» for Вінниця: «Графіки: Світлобот (svitlobot.in.ua), CC BY 4.0, формат
  змінено. Адреси та черги: Вінницяобленерго», with links to Svitlobot and the licence.
- **Reading:** the 12 Svitlobot files every 10 min on a Worker trigger of its own, 5 min after Lviv's run
  (so they never share a run's CPU limit), with «only if changed» requests.
- **Failure:** feature 4 rules for users (old hours up to 3 days, red banner, then grey) plus one email
  to the owner by the review-email route after 1 h of Svitlobot failures in a row, at most one a day.
- **More data sources:** stop searching. Import from the VOE PDF, OSM buildings and the city register,
  measure how many buildings stay grey, look for more only if coverage is poor.
- **Launch bar:** Вінниця is shown to users only if at most about 25% of its addressed buildings stay grey
  (Lviv: 21.5%); above that, find more address data first. The parity check below still applies.

## Parity check, feature 3 (user, 2026-12-19: «all cities must have same features»)
Rule in [decisions.md](decisions.md) («Several cities»). Last step of feature 3, after the build and
before Вінниця is shown to users: compare Вінниця (with Стрижавка) to Lviv for each row below, on the
hidden test city first, then live. Write the result as a table (same / differs / why) under
«Result, feature 3». A difference gets fixed, or the user approves it as a named exception.
- Map: zones, building colours (green, red, mixed, grey), road strips, credits, map point by holding.
- Address search, «Мої місця», підчерга by hand, «кілька черг», marking a house for an address.
- Hours: today and tomorrow on saved addresses, «Оновлено о», cell size (Svitlobot gives half hours;
  LOE's cells differ), the last known schedule offline with the red banner and grey after 3 days.
- Pushes: schedule pushes (today changed, tomorrow's plan, late-night rule), missed change push, return
  alerts, timers.
- Reports and the majority override; places, «Додати місце», sockets and generators, closed place.
- Location: auto city, ask less, location help, `/<city>` links, city chip and picker.
- Data: progress badge, cached files, update button, read limits, edge cache.
- «Про застосунок» (credits per city), install guide, review email, support button.
- Likely gaps to look at first: whether Svitlobot gives tomorrow's hours as early as LOE does, how
  many Вінниця buildings stay grey, Стрижавка's nearest-street rule.

## Plan, feature 3: Вінниця + Стрижавка (approved 2026-12-19: «Approve, build it»)
**Done when:** Вінниця (with Стрижавка) works on the hidden test switch with every Lviv feature
(parity table filled), the coverage report shows the grey share, Lviv behaves exactly as before, tests
pass. Showing Вінниця to users (`live: true`) is a separate go after the launch bar (≤25% grey) and
the parity check.

Facts from the code: every D1 table that holds a subqueue has **no city** (`schedules` keyed by date
alone; `streets`, `houses`, `alerts`, `reports`, `user_places`). VOE uses the same labels 1.1-6.2,
so without a city column Вінниця's 1.1 would overwrite or mix with Lviv's. The Lviv import
(`scripts/import/addresses/run.py`) is built around LOE's PDF; zones and places read fixed paths under
`data/`. `build-data.mjs` writes one set (`lviv`). Svitlobot reader exists
(`svitlobot-client.ts`, `svitlobot-parse.ts`, output already in the app's `Outage[]` shape).

### Steps
1. **VOE PDF parser** (`scripts/import/voe/`, new, pure + tests): `voe-gpv.txt` → rows `(subqueue,
   street, house list)` for «СО "ВМЕМ"» (Вінниця) and Стрижавка's lines in «СО "ВЦЕМ"». Handles
   ranges («1-9а»), lists, `вул.`/`пров.` without spaces, lines broken mid-range (`2-\n4`), a subqueue
   heading that comes after its lines (as on page 1). Named sites («ЗОШ№17», «ЖК …», «Педуніверситет»)
   are matched to an OSM building by exact name when there is one, else listed in the report.
2. **Вінниця houses** (`scripts/import/vinnytsia/run.py` + small modules, reusing `common/` and the
   street-key code): PDF rows matched to the 21,965 OSM buildings with street + number. Streets that
   OSM names differently go in a small alias list (`aliases.py`) that the report helps fill. Output:
   `data/out/vinnytsia/` (`buildings.geojson`, `streets.json`, seed SQL with `city = 'vinnytsia'`).
   The register is **not used**: it has no coordinates and holds applicants' names; at most its
   street names could feed the alias list (your call, see open questions).
3. **Стрижавка** (same folder): every building takes the subqueue of the nearest named road (OSM
   roads file) within 40 m whose name is a Стрижавка street in the PDF; a street under two subqueues
   → «кілька черг». Its streets join the search with no house numbers (search by street, then tap the
   building).
4. **Zones and places for Вінниця:** `zones/run.py` and `places/run.py` take a `--city` (input under
   `data/<city>/`, output under `data/out/<city>/`); Lviv's paths stay the default. Places: the OSM
   file already downloaded plus Overture for the box (download on your go).
5. **Coverage report** (printed by step 2): addressed buildings with one subqueue / several / grey,
   PDF streets not found, named sites not matched. This is the 25% launch bar.
6. **City column in D1** (migration `0004_city.sql`, `schema.sql` follows): `city TEXT NOT NULL DEFAULT
   'lviv'` on `streets`, `houses`, `alerts`, `reports`, `user_places`; `schedules` becomes keyed by
   `(city, date)` and `fetch_state` by city (both rebuilt with copied rows, since the key changes).
   Every query filters by city; reports, places and alerts take the city from their position
   (`city-for-point.ts`). Applied remote first, on your go, before the deploy; Lviv rows keep working
   unchanged.
7. **Svitlobot job** (`apps/worker/src/vinnytsia/hours-job.ts`): second cron `5-59/10 * * * *`;
   `scheduled()` picks the job by `controller.cron`. Reads the 12 files with «only if changed»
   (ETag kept in `fetch_state`), turns today and tomorrow (Kyiv dates) into a schedule and saves it as
   `city = 'vinnytsia'` with Svitlobot's `source_updated_at` as «Оновлено о»; a day it has not
   published stays unstored (as LOE's tomorrow). Then the schedule pushes for Вінниця lines, same code
   as Lviv with the city passed in. CPU checked with `wrangler dev --test-scheduled`.
8. **Failure email** (`vinnytsia/hours-alarm.ts`): `fetch_state` counts failed runs in a row; at 6
   (one hour) and if none sent this Kyiv day, one email via the `EMAIL` binding to `FEEDBACK_TO`
   («Світлобот не відповідає з HH:MM: <reason>»). A good run resets the count.
9. **API by city:** `/api/schedule?city=`, `/api/address`, `/api/houses` (`search-city.ts` adds
   `vinnytsia`); missing `city` = Lviv, so old app copies keep working. Edge cache keys include the
   city.
10. **Web app:** `cities.ts` gets `vinnytsia` (name «Вінниця», `nameAcc` «Вінницю», centre, boxes for
    Вінниця and Стрижавка, `live: false`); `?testcity=1` also makes not-yet-live cities count, so
    Вінниця can be checked live before launch. `build-data.mjs` writes both sets. Schedule store and
    the offline copy (`last-hours-store.ts`) per city; a saved line uses its own city's schedule
    (closes the gap left in feature 2). «Про застосунок» shows the open city's credits (the approved
    Svitlobot / VOE line for Вінниця). Hour strip: half cells already exist for LOE, checked with
    Svitlobot's halves.
11. **Tests** (Vitest + pytest): PDF parser cases from the real text, Стрижавка nearest-road rule
    (39 m / 41 m, two subqueues), migration on a copy of Lviv rows, per-city queries (a Вінниця 1.1
    never shows in Lviv), job with fake fetches (changed / unchanged / failure / 6 failures → one
    email / day not published), API with and without `city`, web stores per city.
12. **Check and parity:** Browser pane at 375 px on `wrangler dev`, `?testcity=1`, Вінниця opened by
    link and by faked position; fill the parity table («Parity check, feature 3») from local, then from
    live after the deploy. Commit on `ux-fixes`; handoff updated as each step lands.
13. **Deploy on your go** (migration `0004` remote first, then deploy from the clean main folder with
    both data sets). Вінниця stays hidden. **Launch** (`live: true` + deploy) only on a second go, once
    the bar and parity are met.

### Open questions in this plan (answered 2026-12-19: recommendations accepted, Overture download OK)
- Register street names as aliases for OSM ↔ VOE names (names column never read)? My proposal: no,
  start with a hand alias list from the report; add the register only if many streets miss.
- Overture download for the Вінниця box: OK to fetch?
- Named sites with no exact OSM name match: leave them out (listed in the report)? My proposal: yes.

### Who builds
Steps 1-5 (import, Python): a subagent on **Opus 5.5 (medium)**, because the PDF text is messy and
matching rules are judgment calls. Steps 6-12 (D1, Worker, web): this session (Opus 5.5) since the
city column touches many queries that must stay consistent. Steps 1-5 and 6-9 share no files and can
run side by side; step 10 needs both.

## Grill, feature 5: faster loading (round 1, user 2026-12-19)
Facts: only Lviv + Оброшине today. First visit waits for about 2.3 MB compressed (coloured
buildings 0.9, zones 0.9, JS 0.4, places + streets 0.1), then grey buildings 1.3 MB in the
background, plus OpenFreeMap tiles. Saved on the phone after that.
- The problem is the download wait: the first visit on mobile data, and the first open after a
  deploy or data import. Saved opens and panning: measured, not assumed.
- Build the per-city file layout now (one set: Lviv with Оброшине); feature 2 adds sets. Paired
  with size cuts that help today.
- Split by city, not by distance from the phone. A city's set holds its nearby supported villages.
- Shrink today's files (coordinate decimals, unused properties, simpler zone outlines), kept only if
  nothing visibly changes at street zoom; each cut measured.
- Measure first (Browser pane, slow mobile connection): what arrives when, time to first colour.
  Numbers go into the plan; only steps the numbers justify stay.
- Research after round 1 (2026-12-19): backup candidates Svitlobot timetables (CC BY 4.0, half hours,
  source time) and vn-progr; they disagree with svitlo.live about 18-19 Dec. No new address source with
  coordinates (details in data-sources.md). Round 2 asked.

Round 2 (user, 2026-12-19, «yes to all»):
- Hours: **Svitlobot timetables main**, svitlo.live backup (used only when the main fails or is stale). **Backup replaced 2026-12-19: Svitlobot only.**
- Before launch the Worker logs both every 15 min for a week, with their differences; launch only if
  they mostly agree or we know which is right.
- Credits in «Про застосунок»: «Світлобот» (svitlobot.in.ua) and vn-progr for hours, svitlo.live as
  backup, VOE for addresses.
- No «погодинно» note; «Оновлено о» uses Svitlobot's `source_updated_at` (VOE's time).
- Council apartment lists: skipped.
- (Round 2) After a data update: open with the saved map at once, fetch new files in the
  background, then switch. While that download runs, show a badge the same size as the
  «Оновити застосунок» pill with the download progress.

Round 3 (user, 2026-12-19, «yes»):
- The comparison job (reads Svitlobot and svitlo.live every 15 min, logs differences, nothing in the
  app) may be built early, ahead of 5 and 2; it gets its own short plan and goes live on the user's go.
- **Replaced 2026-12-19 (Svitlobot only, no backup; see above):** ~~Switch to svitlo.live when Svitlobot's file fails to load, cannot be parsed, or has no hours for today
  while svitlo.live does; switch back as soon as Svitlobot is fine; log every switch.~~
- After launch, when both work but differ, the app shows Svitlobot's hours and only logs the
  difference (no warning to users).
- Grill frontier empty; waiting for the user to confirm the shared understanding before any plan.
- (Round 2) Draw each layer as soon as its file arrives; no waiting for all of them.
- (Round 2) One badge for all loading: «Завантажую карту… 40%» on the first visit, «Оновлюю
  карту… 40%» after an update. Same spot and size as «Оновити застосунок» (under the schedule
  line, home screen only, hidden under panels), calm grey-blue, not tappable, gone when done.
- (Round 2) Keep the files of every opened city for offline use.
- (Round 2) OpenFreeMap background stays as it is unless the numbers point there.
- (Round 2) Success: before/after numbers per step (time to first colour, MB), no fixed target.
- Proposed default (to confirm): if a background update fails (offline, error), keep the saved
  map, hide the badge, try again at the next open.
- Grill frontier empty after round 2; next: measure, then draft the plan.
- Shared understanding confirmed by the user (2026-12-19). Comparison job plan drafted:
  [vinnytsia-compare-plan.md](vinnytsia-compare-plan.md), waiting for approval.

## Measurement, feature 5 (2026-12-19, live version `96017e00`, nothing changed)
How: headless Edge with a fresh profile, driven over CDP (script kept only in the session
scratchpad), simulated slow 4G (1.6 Mbit/s, 150 ms) and a 4x slower CPU; first visit, then a
second visit. Each target (page, MapLibre worker, service worker) gets its own 1.6 Mbit/s in the
emulation, so overlapping downloads look faster than on a real shared link. The Browser pane
cannot run service workers, so it was not used for timing.

**First visit, what happens (ms from start):**
- 0-2700: JavaScript (MapLibre 302 KB is the slowest). 3900: app runs, background style, places.
- 8700-14300: MapLibre fetches `zones.geojson` (1011 KB) itself. **First colour about 14 s**
  (start zoom is 13, where zones show; buildings fade in from zoom 14).
- 7900-19700: the service worker saves everything: buildings 1034 KB, places, streets, and
  **zones a second time** (1011 KB). Places is also fetched twice (73 KB).
- **Coloured buildings about 20 s**: `precached-url.ts` waits until the service worker has saved
  all files, so buildings wait for the second zones download too.
- 23100-31200: grey buildings (1534 KB). Everything in place about 32 s.
- Downloaded in all: about 5.7 MB (zones and places twice), of which OpenFreeMap 0.6 MB.
- On a real shared 1.6 Mbit/s link, by bytes: colour ~14 s+, coloured buildings ~21-25 s, all ~29 s.

**Second visit:** everything from the phone; zones at 2.8 s, coloured buildings 3.2 s, grey 5.6 s
(4x slower CPU). Only `/api/schedule` and `/api/reports` go to the network. Saved opens are fine.

**Risk found:** if a service worker exists but never takes control (registration fails, as in the
Browser pane), coloured buildings wait the full 60 s timeout before loading.

**Compression (KB, compressed):** Cloudflare serves Brotli at a low level. The same files at the
highest Brotli level, and in a compact form (whole-number coordinates stored as differences):

| File | Served today | Max Brotli, same file | Compact form + max Brotli |
|---|---|---|---|
| zones | 1011 | 458 | 283 |
| buildings | 1034 | 586 | 416 |
| buildings-unlisted | 1534 | 853 | 606 |
| maplibre JS + worker | 302 + 150 | 239 + 122 | - |
| own JS | 119 | 98 | - |
| places | 73 | 54 | - |

Coordinates already have 5 decimals and files hold only the properties the app reads, so the
round 1 ideas "fewer decimals, drop properties" give nothing. Simpler zone outlines not measured.

**Estimate on slow 4G with the duplicate removed, buildings not waiting for the full save, and max
Brotli:** colour ~8 s (was ~14), coloured buildings ~11 s (was ~21-25), all ~16 s (was ~29). The
compact form would take about 0.6 MB more off, at the cost of decoding on the phone.

## Plan, feature 5: faster loading (approved 2026-12-19: «build feature 5»)
**Done when:** on the same simulated slow 4G, a first visit shows colour in about 8 s and coloured
buildings in about 11 s (now 14 and 20). Every file is downloaded once, a saved open is no slower,
and data lives in one set per city (`lviv` = Lviv + Оброшине).

### How it works after the change
- **City data leaves the service worker precache.** The app loads its city's files itself, saves
  them in its own cache (`city-data`) and hands them to MapLibre. One download per file, and the
  buildings no longer wait for the whole offline save (`precached-url.ts` and its 60 s wait go).
  The service worker keeps only the app itself (HTML, JS, CSS, fonts, icons, ~0.5 MB).
- **One set per city:** `/data/lviv/manifest.json` (tiny, always asked fresh, saved copy used
  offline) names the files with a content hash in the name, for example
  `zones.3f2a91c0.geojson`. A hashed file never changes, so it is kept for good once saved.
  The city is a constant `lviv` in one module; feature 2 replaces it with the picker.
- **Order:** zones and places first (start zoom 13 shows zones), then coloured buildings, then
  streets, then grey buildings. Each map layer is drawn as soon as its file is there (Q6).
- **Smaller downloads:** the build also writes each data file compressed at the highest Brotli
  level (`.br`). The Worker answers `/data/*` itself and sends the `.br` copy with
  `Content-Encoding: br` to browsers that accept it (all current ones), the plain file to others.
  Hashed files get a one-year immutable cache header; the manifest gets `no-cache`.
  Expected: data 3.6 MB -> 1.9 MB. JS is left to Cloudflare (gain only ~110 KB, and each JS request
  through the Worker would count against the free plan's daily requests).
- **Updates (Q8):** at start the saved files show at once. If the fresh manifest names other files,
  the new ones download in the background, the map switches to them when each arrives, and the
  old ones are deleted. If that fails (offline, error), the saved map stays, the badge hides, and
  the next open tries again.
- **Badge (Q7, Q12, Q13):** «Завантажую карту… 40%» on a first visit, «Оновлюю карту… 40%» while
  an update downloads. Same size and spot as «Оновити застосунок», calm grey-blue, not tappable,
  home screen only, hidden under panels, gone when done. Percent = bytes received of all files
  still to fetch (sizes come from the manifest). If both show, the yellow update pill sits above it.
- **Several cities later (Q9):** each opened city's files stay; only replaced versions of a city
  are deleted.
- **First visit with no network or a failed file:** what is saved is shown; a missing file is
  retried at the next open (today's behaviour for a failed load).

### Steps
1. **Check first: Brotli copies through the Worker.** In `wrangler dev`, then once on a preview
   check: the Worker reads `zones.<hash>.geojson.br` from the static assets and returns it with
   `Content-Encoding: br` untouched (no double compression, right length). If Cloudflare will not
   pass it untouched, drop the `.br` part and keep everything else (then data stays ~3.6 MB, still
   once each instead of twice); I report back before going on.
2. **Build script** (`apps/web/scripts/`, replaces `copy-data.mjs`): split buildings as today, write
   `public/data/lviv/<name>.<hash>.<ext>` plus `.br` and `manifest.json` (file name, plain and
   compressed size per file). Small files: `content-hash.mjs`, `brotli-copy.mjs`, `city-set.mjs`.
   Old `public/data/*` files are removed by the script.
3. **Worker** `apps/worker/src/http/data-files.ts`: `/data/*` route (`run_worker_first` gains
   `/data/*`), picks `.br` or plain, sets content type and cache headers; tests for both cases and
   for a missing file.
4. **App data module** `apps/web/src/city-data/`: `current-city.ts` (the constant),
   `manifest.ts` (fresh, else saved), `file-plan.ts` (pure: which files to fetch, keep, delete),
   `city-cache.ts` (Cache Storage read/write, fetch with byte progress), `load-progress.ts` (pure
   store: idle / first load / update, percent), `use-city-file.ts` (hook giving a file as an object
   URL or parsed JSON). Each file under ~150 lines.
5. **Use it:** zones and both building layers get their data from the module (`setData` per file
   as it arrives); `use-places.ts` and `AddressPicker.tsx` read places and streets from it instead
   of `useStaticJson`. Remove `precached-url.ts`, `pwa/data-cache.ts`, the data globs in
   `pwa/options.ts`; the app deletes the old `app-data` cache once.
6. **Badge** `app/LoadingBadge.tsx` with its style in `app/home.css`, shown in `HomeTop` next to
   `UpdateButton`.
7. **Checks:** tests for `file-plan`, `load-progress` and the Worker route; full test run, type
   check, build. Then the measuring script against `wrangler dev` (service workers work on
   localhost): first visit, second visit, and an update (change one file, rebuild). Browser pane at
   375 px for the badge and colours. Numbers go into a "Result, feature 5" section.
8. **Deploy only after a separate go-ahead**, from a clean tree; after deploy, measure the live site
   with the same script. Rollback: `npx wrangler rollback ea168b80-16a6-4faf-bbe8-81f759f37306`
   in `apps/worker` (the live version since the comparison job).

## Result, feature 5 (built and committed 2026-12-19, not deployed)
**Files.** New: `apps/web/scripts/{build-data,city-set,content-hash,brotli-copy}.mjs` (replaces
`copy-data.mjs`), `apps/web/src/city-data/{current-city,manifest,file-plan,city-cache,city-files,
load-city,load-progress,use-city-file}.ts`, `apps/web/src/features/map/city-source.ts`,
`apps/web/src/app/LoadingBadge.tsx`, `apps/worker/src/http/data-files.ts`, tests
`apps/web/test/city-data.test.ts`, `apps/worker/test/data-files.test.ts`. Changed: `building-layer.ts`,
`zone-layer.ts`, `use-maplibre.ts`, `use-places.ts`, `AddressPicker.tsx`, `main.tsx`, `App.tsx`,
`home.css`, `pwa/options.ts`, `apps/web/package.json`, worker `env.ts`, `router.ts`, `wrangler.toml`
(`binding = "ASSETS"`, `/data/*` in `run_worker_first`), running.md. Removed: `precached-url.ts` and
its test, `pwa/data-cache.ts`, `state/use-static-json.ts`.

**Changes from the plan.**
- No saved manifest: what is saved is read from the `city-data` cache's own file names (a file's
  key is its name before the hash). Offline works the same, and a half-finished update cannot
  leave a manifest naming files that are not there.
- A downloaded file goes to the map first and is saved after, while the next file downloads; the
  old copy is deleted only once the new one is saved.
- The manifest request gives up after 10 s (a stuck network had kept it open for minutes in a test;
  the saved map showed anyway).
- Step 1's check on a Cloudflare preview was not possible (`preview_urls = false`); checked in
  `wrangler dev` only (469 KB Brotli copy of zones passed byte for byte with `Content-Encoding: br`).
  The live check comes with the deploy.

**Checks.** 765 tests pass (10 new for the plan, manifest, hashing and badge, 6 for the Worker
route), type check clean, build clean; the precache is 20 app files (2.1 MB before compression), no data.

**Measured against `wrangler dev`** (headless Edge, slow 4G 1.6 Mbit/s 150 ms, 4x slower CPU,
fresh profile). Caveat: Chrome asks for Brotli only over HTTPS, so locally data came gzipped
(zones 875 KB instead of 458); live should be faster than this.

| | Before (live `96017e00`) | After (local, gzip) |
|---|---|---|
| Colour (zones in) | ~14 s | 12.6 s |
| Coloured buildings | ~20 s | 18.4 s |
| Everything | ~32 s | 27.5 s |
| Downloaded | 5.7 MB (zones, places twice) | 4.3 MB, each file once |
| Second visit, data on the map | 2.8 / 3.2 / 5.6 s | 1.7 - 3.1 s |

Update (zones renamed in `dist`, same profile): saved map at 2.8-4.2 s, only zones downloaded
(875 KB), map switched at 9.3 s; afterwards one zones file in the cache. Badge seen at 375 px:
«Завантажую карту… 10%» at 8 s, 48% at 15 s, gone when done; under the schedule line, above
«На головний екран» (screenshot in the session scratchpad only).
Not checked: a real phone, Safari/iOS, the live site with Brotli.
**LIVE 2026-12-19 as Worker version `af66895d-dc82-47a9-9dcd-bbcb56370265`** (deployed from the
main folder at `8d8a18f`, the rewritten history's copy of `9df578b`; 778 tests, type check, build and
dry run passed first; only cron `*/10`). Rollback: `npx wrangler rollback
8b8ee081-2f4a-4e41-b70c-8e8111f935f8` in `apps/worker`. Live checks: `/`, `sw.js` and
`data/lviv/manifest.json` match the build; zones served with `Content-Encoding: br`, 469,022 bytes,
byte-identical to the build's `.br`, `immutable` cache header; `/api/schedule` 200; the old
`/data/zones.geojson` is 404 (old app versions read their precached copy until they update). Browser
pane: zones coloured over Lviv, all five files in the `city-data` cache, each downloaded once.
Not done: a real phone, Safari/iOS.

**Live slow-4G measurement (2026-12-19, version `af66895d`).** Same setup as before (headless Edge,
fresh profile, 1.6 Mbit/s 150 ms, 4x slower CPU; script rebuilt in a session scratchpad only). The
data files now come one after another, so the page's single emulated link is a fair stand-in for a
real shared one. MapLibre's worker could not be throttled (CDP "Not supported"), so OpenFreeMap tiles
(~0.6 MB) are not in the numbers.

| | Before (live `96017e00`) | Estimate in plan | Live now |
|---|---|---|---|
| Colour (zones in) | ~14 s | ~8 s | 7.8 s |
| Coloured buildings | ~20 s | ~11 s | 11.6 s |
| Everything | ~32 s | ~16 s | 16.6 s |
| Downloaded (without tiles) | 5.1 MB | 1.9 MB data | 2.5 MB in all (data 2.0 MB, JS 0.4) |
| Second visit | 2.8 / 3.2 / 5.6 s | | network done at 0.9 s, only manifest, schedule, reports (7 KB) |

All data files Brotli (`zones` 459 KB, `buildings` 586, `unlisted` 853, `places` 55, `streets` 21);
JS comes as zstd from Cloudflare. Badge «Завантажую карту…» from 5.3 s (0%) to 16.7 s, rising
steadily, then gone. All five files in `city-data` afterwards. The «Done when» targets are met.

### Not in this plan (later, only if the numbers ask for it)
- Compact coordinate format (another ~0.6 MB off, but decoding on the phone).
- Simpler zone outlines (not measured).
- Saving OpenFreeMap tiles ahead of time (Q10).

### Subagents
None: steps 2-6 hang together (file names, manifest shape, cache), easier kept in one head. If you
prefer, step 3 (Worker route and its tests) could go to a Sonnet 5.5 subagent (medium effort): one
well-scoped file.

## Grill, feature 2: several cities (round 1, user 2026-12-19)
Facts: the city is one constant (`apps/web/src/city-data/current-city.ts`, `lviv`); data is one set
per city under `/data/<city>/`; `state/last-position.ts` keeps the last fix. Only Lviv has data.
- Q1 Build now, picker and location check hidden until a second city is live; a hidden test city for checks.
- Q2 Стрижавка goes in the `vinnytsia` set (one picker entry «Вінниця»), like Оброшине in `lviv`.
- Q3 Phone inside a city's area → that city; outside all areas → picker, nearest city first.
- Q4 **Changed by the user: check the location on every app start** (not only the first). Details in round 2.
- Q5 First open: one soft line «Дозволите визначити місто?» («Так» / «Обрати вручну») before the system
  popup; refused or failed → picker; a saved fix under 24 h is used without asking.
- Q6 Picker: bottom sheet, a plain list of **city names only, big** (no sub-line, no map, no search).
- Q7 Change later: a small quiet chip with the city name on the map.
- Q8 Alerts work whatever city is open; saved lines show all cities with the city name; tapping one
  from another city switches to it.
- Q9 Search only the open city; on no result, «Шукаєте в іншому місті? Змінити місто».
- Q10 `svitlomap.online/<city>` opens that city and skips the location ask.

Round 2 (user, 2026-12-19, «yes to all»), the start-up check from Q4:
- Q11 Check on every start only if the last location request worked; after a refusal never ask on
  start again (the chip still changes the city). Avoids a popup on each iPhone opening.
- Q12 The saved city opens at once; the check runs in the background (about 10 s limit); slow or
  failed → nothing changes, no message.
- Q13 Start check finds another city → switch by itself, toast «Відкрито Вінницю» with «Повернути Львів».
- Q14 A hand choice (picker or `/<city>` link) stops auto switching until «Визначати автоматично»
  (a line at the top of the picker) is chosen.
Grill complete pending the user's confirmation; next: draft "Plan, feature 2".

## Plan, feature 2: several cities (approved 2026-12-19: «Approve, new session»)
**Done when:** with a hidden test city switched on, every case from the grill works in the Browser
pane at 375 px (first open allowed / refused / outside all areas, start-up switch with toast, hand
choice sticks, `/<city>` link, chip and picker, saved lines and search hints), tests pass, and with
the test city off **nothing a user sees changes** (only Lviv is live).

Facts from the code: the city is `CURRENT_CITY` (`city-data/current-city.ts`), loaded once in
`main.tsx` (`startCityLoad`); map layers get files through `city-data/city-files.ts` by key, so new
files for the same key redraw them. The map starts at `LVIV` in `features/map/map-setup.ts`.
`SERVICE_AREAS` (Lviv, Оброшине boxes) is in `packages/shared/src/report-settings.ts`. Search
(`/api/address`, `/api/houses`) and `/api/schedule` are server side and Lviv only. The Worker
already serves `index.html` for unknown paths (`not_found_handling = "single-page-application"`).

### Steps
1. **City list** (`packages/shared/src/cities.ts`, new): `{ id, name, center, areas, live }` for
   `lviv` (areas = today's two boxes; `SERVICE_AREAS` is built from it, so reports keep working) and
   a hidden `test` city (a made-up box away from Lviv, reusing Lviv's data, `live: false`).
   `city-for-point.ts` (pure): inside a city's area → that city; else the list by distance to
   centres (nearest first) for the picker. Only live cities count, plus `test` when switched on.
2. **Test switch** (`city-data/test-city.ts`): `?testcity=1` turns the test city on for this phone
   (local storage), `?testcity=0` off. Never linked anywhere.
3. **Current city as a store** (`city-data/current-city.ts` rewritten): read, set, subscribe.
   On a switch `load-city.ts` loads the other set (each city's saved files stay, as decided in
   feature 5) and `city-files.ts` hands the map that city's files; the map flies to its centre.
   `main.tsx` starts loading the chosen city instead of the constant.
4. **Choice on the phone** (`state/city-choice.ts`): `{ city, by: "auto" | "hand", locationOk }`
   under one key. `features/city/start-city.ts` (pure) decides at start: `/<city>` link → that city,
   hand; else saved city; else first open (step 5). Picker, chip and every ask are skipped while
   only one city counts: the app opens Lviv exactly as today.
5. **Start flow** (`features/city/use-city-start.ts`, `CityAsk.tsx`):
   first open → a saved fix under 24 h decides with no ask; else the soft line «Дозволите визначити
   місто?» («Так» / «Обрати вручну») → system popup → city by step 1; refused, failed or outside
   all areas → picker. Later starts → saved city at once; if `by = auto` and `locationOk`, a
   background fix (10 s limit, fresh fix saved with `savePosition`); another city → switch and
   toast «Відкрито Вінницю» with «Повернути Львів» (`CityToast.tsx`, about 6 s). A refused or
   failed request sets `locationOk = false`, so starts never ask again.
6. **Picker and chip** (`features/city/CityPicker.tsx`, `CityChip.tsx`, `city.css`): bottom sheet
   like the others, big city names only, «Визначати автоматично» as the top line (asks for the
   location, sets `by = auto`). Picking a city sets `by = hand`. The chip: a small grey-blue pill
   with the city name under the legend in `HomeTop`, opens the picker. *(Spot is my proposal; say
   if you want it elsewhere.)*
7. **Links** (`app/use-city-link.ts`): `/lviv`, `/vinnytsia` (once live) open that city as a hand
   choice; the address bar keeps the path of the open city only when it came from a link.
8. **Saved lines** (`line-model.ts`, `SavedLines.tsx`, `LineCard.tsx`): a `city` field on new lines;
   missing → `lviv`. With two or more cities the card shows the city name; tapping a line of another
   city switches to it. Alerts unchanged (they run on the server by subqueue and point).
9. **Search** (`address-api.ts`, `houses-api.ts`, Worker routes): the app sends `city`; the Worker
   answers `lviv` as today and an empty list for any other city until feature 3 adds data. On no
   result, with two or more cities: «Шукаєте в іншому місті? Змінити місто» opens the picker.
10. **Checks and docs:** unit tests for steps 1, 4, 5 (decisions), 8; Browser pane at 375 px with
    `?testcity=1` (fake geolocation for inside / outside / refused); with the test city off, compare
    a first open with today's live site. Type check, build, commit on `ux-fixes`. Deploy only on
    your go (nothing changes for users).

### Not in this plan
Вінниця data, its schedule and its search addresses (feature 3). `/api/schedule` stays Lviv only.

### Who builds
In a new session (user, 2026-12-19), on **Opus 5.5 (medium)**: several files share one state
(current city, choice, start flow), easier to keep in one head than to split among subagents.

## Result, feature 2 (built and committed 2026-12-19 on `ux-fixes`, not deployed)
Steps 1-10 built as planned. 805 tests pass (new: `packages/shared/test/cities.test.ts`,
`apps/web/test/city-start.test.ts`, search-city cases in the Worker's address and houses tests),
type check and build pass. **While only Lviv counts nothing changes for users:** no chip, ask,
picker or saved choice; the only wire change is `&city=lviv` on `/api/address` and `/api/houses`.

Files: shared `cities.ts` (list, `SERVICE_AREAS` from the live cities, `activeCities`),
`city-for-point.ts`; web `city-data/{current-city,use-current-city,test-city}.ts` (store, test
switch), `state/{city-choice,city-picker}.ts`, `features/city/` (`start-city.ts` pure decisions,
`city-boot.ts`, `city-actions.ts`, `find-city.ts`, `use-city-start.ts`, `CityAsk/Toast/Chip/Picker/
Layer.tsx`, `city.css`), `features/map/use-city-fly.ts`, `app/use-city-link.ts`,
`features/lines/line-city.ts`; Worker `http/search-city.ts`.

Choices made while building (all small, none in the plan's text):
- The test city has a `dataCity` (`lviv`): it loads Lviv's files, so switching Lviv ↔ test reloads
  nothing; a switch to a different data set clears the shown files and loads that set.
- Cities carry `nameAcc` («Відкрито Вінницю» / «Повернути Львів»).
- A refusal sets `locationOk = false` at the first ask, at the picker's «Визначати автоматично»
  and at the start-up check; a timeout or failure at the start-up check changes nothing (it is
  silent, as decided), but a refusal there does set it.
- «Обрати вручну» saves the open city as a hand choice at once; a fix outside all areas saves
  nothing (the person may be travelling), so the next start decides again.
- Picker order: nearest centre first when there is a saved fix, else the list's order.
- The no-result hint also shows when the typed street matches no street, not only on a missing
  house. Opening the picker from the search leaves the search sheet open under it.
- Lines of another city still show the open city's schedule until feature 3 gives each city its
  own; `/api/schedule` stays Lviv only.

Checked in the Browser pane at 375 px with `?testcity=1` and a faked `navigator.geolocation`
(an iframe of the app, localStorage prefilled): first open allowed (test city, saved auto) /
refused / failed / outside all areas (picker each time, refused and failed save `locationOk=false`) /
«Обрати вручну»; a fresh saved fix decides without an ask, a fix outside opens the picker; later
start with an auto choice switches to another city with «Відкрито Львів» + «Повернути Тест» (toast
goes after 6 s, «Повернути» saves a hand choice); a hand choice makes no location call at the next
start; after a refusal the next start asks nothing; a slow check (no answer) changes nothing; a
refused check sets `locationOk=false`; `/test` link opens the test city as a hand choice and the
path goes back to `/` on the next switch; picker «Визначати автоматично» (inside / outside /
refused); saved lines show the city name and a line of another city opens that city; search sends
`city=test`, gets nothing and shows «Шукаєте в іншому місті? Змінити місто» that opens the picker.
With the test city off a first open writes nothing to the phone and shows no chip or ask.
Not checked: a real phone, a real geolocation prompt (the pane fakes it), the real second city.
Deploy: nothing visible changes for users; deploy only on your go.

**Deployed 2026-12-19:** LIVE as Worker version `93958b4e-579e-4b11-9cb7-690bf5750586` (commit `426fa05`); rollback `npx wrangler rollback d077be90-00dc-4579-afb2-e147fac4256a` in `apps/worker`. Live files match the build; `/api/houses` gives houses for `city=lviv`, `[]` for `city=test`.

## Result, feature 3 import (steps 1-5, built 2026-12-19, not committed)
Subagent (Opus 5.5). Commands in [running.md](running.md) («Вінниця + Стрижавка»).
- **Code:** `scripts/import/voe/` (parser: `sections.py`, `cells.py` (label mid-cell, cut by
  fewest lines off), `normalize.py`, `entries.py`, `house_list.py`, `stryzhavka.py`, `parse.py`,
  tests), `scripts/import/vinnytsia/` (`run.py`, `area.py`, `street_match.py`, `aliases.py`,
  `city.py`, `sites.py`, `nearest_road.py`, `stryzhavka.py`, `colour.py`, `seed.py`, `report.py`,
  `fetch_overture.py`, tests). `zones/run.py` and `places/run.py` take `--city vinnytsia`; Lviv
  outputs re-run byte-identical. Lviv seed now deletes `WHERE city = 'lviv'` (addresses.sql
  regenerated: same rows, 1,257 PDF streets, 25,030 houses; villages.sql identical); village
  seed test uses the 7-column tables. 137 Python tests pass.
- **New input:** `data/vinnytsia/osm-boundaries.json` (Overpass, the two relations) and
  `data/vinnytsia/overture.parquet` (5,864 places, release 2026-11-18.0, same route as Lviv).
- **Outputs:** `data/out/vinnytsia/{buildings.geojson (61,038 outlines, 10,204 coloured),
  streets.json (367: 321 Вінниця, 46 Стрижавка), places.json (740: 503 OSM + 237 Overture, 275
  with a subqueue), zones.geojson (656 areas, 1,460 borders)}`, `data/seed/vinnytsia_addresses.sql`
  (8,821 houses, 8,464 with coordinates), `data/seed/vinnytsia_places.sql`.
- **Coverage (launch bar NOT met):** 20,654 addressed buildings in Вінниця: one subqueue 7,607
  (36.8%), several 926 (4.5%), **grey 12,121 (58.7%)** vs the ≤25% bar (Lviv 21.5%). Of the grey,
  9,277 are on streets VOE does not list (mostly private-house districts: Олеся Гончара,
  Чикаленка, Миргородського...) and 2,844 on listed streets outside the listed numbers. Counting a
  whole-street mention also on streets VOE lists with numbers would leave 50.4% grey (not done:
  it risks wrong colours, e.g. «вул.Хм.Шосе» under 1.2). 205 VOE street names not in OSM's
  addresses (renamed streets, typos, plural «провулки»); 133 named sites, 4 outlines coloured by
  exact name, the rest listed in the report.
- **Стрижавка:** 4,610 outlines, 1,669 coloured (36.2%), 148 with two subqueues (Київська,
  Молодіжна: 1.1 and 4.1), 97 by their own addr:street. 25 VOE streets matched to OSM roads, 21
  not (no named OSM road: Садова, Пушкіна, Сєдова, Чкалова...; listed in streets.json by VOE name).
- **Open:** grey share far above the bar: needs more address data (or a looser rule) before
  launch; `places.sql` for Lviv still starts with `DELETE FROM places;`, so loading it after
  `vinnytsia_places.sql` wipes Вінниця's places (load Lviv first, or give Lviv a box delete).

## Result, feature 3 (steps 6-12, built 2026-12-19, not deployed)
- **Smaller than planned:** reports and added places got no `city` column: their rules match by
  distance (300 m), so two cities never mix. Only `streets`, `houses`, `alerts` and `schedules` carry a
  city (migration `0004_city.sql`); the Вінниця job keeps its state in a new `city_fetch_state`.
- **Worker:** `vinnytsia/hours-job.ts` on cron `5-59/10` (`cron.ts` picks by `controller.cron`):
  Svitlobot «only if changed» (ETags; all 304 → only `fetched_at` moves), a full read on the first run of
  each Kyiv day (bug found by a test: otherwise the new tomorrow is never stored), today + tomorrow saved
  as `vinnytsia` with Svitlobot's time in Kyiv; a day it has not published stays unstored. Failures
  counted in a row; at 6 one email «SvitloMap: Світлобот не відповідає» via `EMAIL` to `FEEDBACK_TO`, at
  most one a Kyiv day (`hours-alarm.ts`). Schedule pushes run over all cities in one plan
  (`alerts/city-days.ts`: Вінниця subqueues keyed `vinnytsia:1.1`, Lviv's stay bare so stored baselines
  still match), from both triggers; return alerts read the report's city. API: `city` on
  `/api/schedule`, `/api/address`, `/api/houses` (missing = Lviv; `test` → 404 / empty). Alert lines
  take an optional `city` (else from the point, else Lviv).
- **App:** `vinnytsia` in `cities.ts` (`live: false`; `?testcity=1` now shows every hidden city);
  `SERVICE_AREAS` = every city with data. Per-city schedule hooks (`use-city-schedules.ts`): only the open
  city and cities of saved lines fetch; phone copies per city (Lviv keeps its old keys). A line card reads
  its own city's hours (`line-hours.ts`); alert lines send `city`. Texts that named Lviv's sources now
  follow the open city (`city-data/city-texts.ts`: «Джерело: Світлобот», «немає в списку
  Вінницяобленерго», alert consent, «за межами …» lists the active cities, unchanged while only Lviv
  counts). «Про застосунок» per city (`about-cities.ts`) with the approved Svitlobot credit and links.
  The map's building credit now reads «адреси Львова: Львівська міська рада (CC BY)» (one source for
  both cities). `build-data.mjs` builds `vinnytsia` when `data/out/vinnytsia/` exists.
- **Import follow-up:** Lviv's `places.sql` now deletes only outside the Вінниця box (was `DELETE FROM
  places;`), set in `places/run.py`; the seed file's first line was changed the same way.
- **Checks:** 791 JS tests, 137 Python tests, type check, build. Local: migration 0004 kept 25,559 Lviv
  houses and 4 schedules; Вінниця seeds loaded (9,844 house rows, 740 places); the local cron read real
  Svitlobot (19 Dec, no outages, tomorrow not published) and the second run took the 304 path. Browser
  pane on `wrangler dev`: `/vinnytsia?testcity=1` shows coloured zones, chip «Вінниця», «Джерело:
  Світлобот»; «Соборна, 10» → 1.1 + 2.2 («кілька підчерг»), saved with `city: vinnytsia`; with Lviv
  open that card shows «Вінниця · відкрити місто» and Вінниця's hours (both schedules fetched); «Про
  застосунок» in Вінниця shows the credit with both links; `?testcity=0` with an empty phone: no chip,
  «Джерело: ЛОЕ», only `city=lviv` fetched.
- Not checked: a real phone; «Де зарядитись» and reports in Вінниця (same code, positions inside the new
  area); schedule pushes on a device (unit tests only); half-hour cells on screen (no Вінниця outages on
  19 Dec); remote database.

### Parity check, feature 3 (local, 2026-12-19)
| Area | Result | Note |
|---|---|---|
| Zones, building colours, road strips | same | zones 656 areas, 1,460 borders, same pipeline |
| Grey buildings | **differs** | 58.7% of addressed buildings grey (Lviv 21.5%): **launch bar not met** |
| Map credits | same | building credit names Lviv's register as Lviv's |
| Address search, «кілька черг» | same | checked (Соборна 10) |
| Стрижавка search | differs (approved) | streets only, no house numbers (grill round 1 rule); 21 streets with no OSM road |
| «Мої місця», city on card, other-city hours | same | checked |
| Підчерга by hand, marking a house | same code | not clicked in Вінниця |
| Hours today/tomorrow, «Оновлено о», source | same | Svitlobot time; tomorrow as soon as Svitlobot publishes (timing unknown, watch live) |
| Half-hour cells | same model | Svitlobot halves → the same `Outage` periods; not seen on screen yet |
| Offline copy, red banner, grey after 3 days | same | per city, unit tested |
| Schedule pushes, missed push, return alerts | same | unit tested across two cities |
| Reports, places, «Додати місце» | same | 740 places; area includes Вінниця |
| Auto city, `/vinnytsia` link, chip, picker | same | checked |
| «Про застосунок» credits | same | per city, checked |
| Page title and share preview | same | both cities named since the launch |
| Install guide, review email, support button | same | no city in them |

**Launched 2026-12-20** with the grey share as an approved exception ([vinnytsia-launch-plan.md](vinnytsia-launch-plan.md)).

As written before the launch: **before Вінниця can be shown:** the grey share (find more address data or decide on a looser rule),
the page title at launch, and the user's go.

