# City switch plan (approved and BUILT 2026-12-20, not deployed)

User, 2026-12-20: «1) Transition between cities faster 2) 'De ya' should auto change city
3) Vinnytsia had no data at all, not colored».

## What was found
**3, no colours: a bug, live now, both directions.** `startCityLoad` (`city-data/load-city.ts`) is called
once, in `main.tsx` at start. Nothing calls it when the open city changes. An in-app switch (picker,
first-open question, start-up check, a saved line) flies the map and loads the new schedule, but never the
city's zones, buildings, places or streets.
- Seen on the live site, Вінниця → Львів: after 9 s the only request was `/api/schedule?city=lviv`, and the
  map was empty, although Lviv's files were already saved on that device.
- Opening the app again, or `/vinnytsia`, loads the right files. The launch check saw colours that way.
- The server is fine: Вінниця's schedule and manifest both answer 200, and the map is coloured after a fresh start.
- It came with feature 2. The test city reuses Lviv's files, so its checks could not show it.

**1, slow switch.** The map animates the whole 320 km flight: about 5.6 s by MapLibre's own formula
(calculated, not timed), fetching background tiles on the way. Also, once the load is fixed, the old city's
remaining downloads would keep running and compete with the new city's.

**2, «Де я».** It only moves the map to the phone (`moveOrigin` in `App.tsx`). It never looks at the city.

## Steps
1. **Load on switch** (`main.tsx`, `load-city.ts`): subscribe to the city store, so every way of switching
   loads the new set. Saved files show first, as at start.
   - The old city's downloads are cancelled (`AbortController`, passed to `download` and `fetchManifest`).
     Each load has its own token, so a quick Львів → Вінниця → Львів cannot mix files or end the other's
     progress badge.
   - The old city's zones, buildings and places leave the map at once, and an open popup closes.
2. **Jump, not fly** (`use-city-fly.ts` → `use-city-move.ts`): `jumpTo` the new centre. Moves inside a city
   still fly.
3. **«Де я» switches the city**: the point is inside another city → open it, go straight to the point (not
   the centre first), and show the existing message «Відкрито Вінницю» with «Повернути Львів».
   - Outside all cities, or already in the right one: as today.
   - A city chosen by hand stays a hand choice, now of the new city. So starts still do not switch by
     themselves until «Визначати автоматично» (feature 2, Q14, unchanged).
   - The toast state moves from `use-city-start.ts` to a small store, since two places now show it.
   - «Повернути» also drops the point, so the old city is not measured from the new one.
4. **«Де зарядитись»** (proposed, not asked for): the same switch when its location request finds another
   city. Otherwise it lists places 320 km away. A point picked by hand on the map never switches.
5. **A point left from the other city** is dropped when the city is changed in the picker, for the same reason.
6. **Tests:** the load runs on a switch and downloads the new folder; an old load is cancelled and delivers
   nothing; a quick there-and-back ends with the right files; «Де я» decisions (other city, same city,
   outside, hand choice kept). Then all JS tests, type check, build.
7. **Check in the Browser pane** at 375 px on the local Worker, with a faked location:
   - both directions with nothing saved and with both cities saved, switching while the first city loads,
     «Де я» and «Повернути», the chip, the picker, a saved line of the other city;
   - time from the tap to the first colours, saved and not saved, with nothing else running.
     Target with saved files: under 1.5 s. If it misses, the result is reported before anything more is built.
8. **Commit** on `ux-fixes`, update the handoff. **Deploy only on the user's go.**

## Not in this plan
Downloading the other city ahead of time: it would cost every user data for a city most never open.
The 58.7% grey houses in Вінниця are a separate matter (missing addresses).

## Who builds
Main session (Opus 5.5), no subagents: the steps share the same city state.

## Result (2026-12-20)
Steps 1-8 built as planned (steps 4 and 5 included: «Build it»). 797 JS tests (6 new in
`apps/web/test/city-switch.test.ts`), type check and build pass.

**Speed target missed.** Local Worker, 375 px, this PC, from the tap to the files being in the map (drawing
the colours comes after that, so these are lower bounds):

| Case | Zones in | All in |
|---|---|---|
| Вінниця, first time | 1.3 s | 2.6 s |
| Вінниця, saved (3 switches) | 1.3 / 1.9 / 1.6 s | 1.3 / 2.0 / 1.7 s |
| Львів, saved (4 switches) | 2.1 / 2.2 / 2.8 / 2.7 s | 2.3 / 2.4 / 3.0 / 2.9 s |

Target was under 1.5 s saved. Likely cause (not proven): saved files all go to the map at once, so the small
zones wait for the 9-11 MB grey buildings to be read. A first visit hands them over one by one, and there the
zones do arrive before the rest. Proposed next: hand saved files over one by one too, zones first. It would
also help every normal start. Not built: the plan says to report first.

**Seen in the Browser pane** (faked location): both directions, saved and not; a switch while Львів was still
being put on the map; «Де я» to the other city (goes to the point, message, hand choice kept), «Повернути»,
«Де я» outside all cities; the picker drops the old point; «Де зарядитись» switches, and after «Повернути»
following the phone does not switch back.
**Not checked:** a real phone, a slow network, the start-up check in the browser (its code path changed; tests
only). Cancelling a download half-way is covered by tests, not seen in the browser.

**Added while building** (same fault: the map at a city whose data is not loaded):
- «Мої місця» takes the map home only to an address in the open city.
- «Позначити будинок на карті» for an address in the other city opens that city first.
- A street chosen in the search is dropped when the city changes.

Known: someone in Львів looking at Вінниця is taken back to Львів by «Де зарядитись» when it asks for the
location. A press and hold on the map picks a point there without asking.
