# City switch plan (approved, built and LIVE 2026-12-20)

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
2. **Fly in under 2 seconds** (`use-city-fly.ts` → `use-city-move.ts`, `city-flight.ts`). First planned and built
   as a jump; changed by the user the same day: «flying is nice, just make it faster, so that its not more then
   2 seconds». A fixed 1.8 s flight; the data starts loading at the tap. Moves inside a city are unchanged.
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
     Target with saved files: under 1.5 s (set for the jump; with the flight see «Flight» below). If it misses, the result is reported before anything more is built.
8. **Commit** on `ux-fixes`, update the handoff. **Deploy only on the user's go.**

## Not in this plan
Downloading the other city ahead of time: it would cost every user data for a city most never open.
The 58.7% grey houses in Вінниця are a separate matter (missing addresses).

## Who builds
Main session (Opus 5.5), no subagents: the steps share the same city state.

## Result (2026-12-20)
Steps 1-8 built as planned (steps 4 and 5 included: «Build it»). 797 JS tests (6 new in
`apps/web/test/city-switch.test.ts`), type check and build pass.

**With the jump (replaced, see «Flight»): speed target missed.** Local Worker, 375 px, this PC, from the tap to the files being in the map (drawing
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

## Flight (2026-12-20, replaces the jump)
- A fixed `duration`. MapLibre's `maxDuration` is no limit: a longer flight becomes a jump (`camera.ts`).
- «Де я» switches the city and moves the map to the phone. The second move used to be a flight of its own; now it
  is skipped when the flight already goes there, or ends when the flight would have (`moveDuring`).
- Phones set to reduce motion jump, as MapLibre does for every flight.

Measured on the local Worker, 375 px, this PC, both cities saved, page drawing normally (7-21 ms per frame):

| Switch | Flight | Coloured |
|---|---|---|
| Picker → Вінниця (2) | 1.83 / 1.81 s | 3.2 / 2.4 s |
| Picker → Львів (2) | 1.90 / 1.82 s | 2.8 / 2.3 s |
| «Де я» → Вінниця | 1.81 s | 2.7 s |
| «Повернути Львів» | 1.82 s | 2.4 s |

One movement per switch each time; the data is asked for about 1 ms after the tap (measured with a 2.0 s flight,
also for «Де я» → Львів and «Повернути Вінницю»). So the colours come 0.5-1.3 s after the map stops.
**Careful when timing in the Browser pane:** while it is hidden the page draws one frame a second, and times come
out up to a second too long. Check the frame rate first. Whether this touched the jump table above is not known.

**Live** as Worker version `a4b33298-1055-4c30-9967-7f22d4d3e9c7` (commit `c5e2c5c`); checks and rollback in [session-handoff.md](session-handoff.md).

## Plan: soft start and landing, very fast middle (2026-12-20, approved, built and LIVE)
User: «add that flying around, but make it fast, transition in/out is slower, while the flight is very fast».

Now: 1.8 s with MapLibre's default easing, which leaves abruptly (about 40% of the path in the first quarter of
the time) and only slows down at the end.
1. `city-flight.ts`: a pure `cityFlightEasing` (cubic ease-in-out). First quarter of the time: 6% of the path;
   middle half: 88%; last quarter: 6%. Top speed is 3 times the average.
2. `use-city-move.ts`: pass it as `easing` to the city `flyTo`. The total stays 1.8 s (the user's limit is 2 s).
3. Unchanged: moves inside a city; a move that redirects a flight under way (a soft start there would look like a
   stop); reduced motion still jumps; data still loads at the tap.
4. Tests: starts at 0, ends at 1, slow ends, fast middle. Then all JS tests, type check, build.
5. Browser pane at 375 px: both directions and «Де я», checking the total time and the speed curve.
6. Commit on `ux-fixes`, update the handoff. Deploy only on the user's go.

If it still feels too even: quintic easing (middle half 97%), same place, one line.
Built by the main session (Opus 5.5), no subagents.

**Result.** 801 tests pass, 1 fails on purpose (the CC BY credit); type check and build pass. Browser pane, 375 px,
local Worker, both cities saved, 7 ms per frame when still:
- One flight per switch, ending at the right place: the picker both ways and «Де я» (faked location). 1.8-2.0 s.
- **Reduced motion is on for this PC** (Windows animations are off), so the app jumps here and shows no flight, as
  MapLibre does by default. The flights were measured with that bypassed in the page only (`essential: true`).
  Decided by the user, 2026-12-20: keep the jump for devices with reduced motion.
- **The flight freezes for 0.4-0.5 s** about 0.4-0.8 s in, and for about 0.3 s a second time. The old easing has the
  same freezes (4 runs each). Likely cause, not proven: the new city's saved files being put on the map during the
  flight. The fast middle falls partly into the freeze, so it is seen as a skip.
- Not checked: a real phone, how it looks by eye.

## Plan: no freeze, no empty map in flight (2026-12-20, approved, built and LIVE)
User: «fix + map is not loaded during flight (fixable or not)».

### What was found (Browser pane, local Worker, this PC, reduced motion bypassed, flights both ways)
- **The freeze is the city data.** All three map files go to the map at the tap. With all of them held until landing
  there is no freeze at all: about 260 frames per flight instead of 48-80. Labels and background do not cause it.
- But then the colours come late: 3.0-3.4 s after the tap. With the zones given at the tap and only the two building
  files held: coloured after 0.35-0.75 s, before the landing; longest freeze 0.11-0.24 s (was 0.44-0.47 s).
  In the first flight after opening the app, with no background tiles saved: longest 0.13-0.27 s (was 0.70-0.77 s)
  and coloured after 0.4-0.9 s (was 2.8-3.0 s). Buildings only show from zoom 14, the flight lands at 13.
- **The empty map:** the background tiles cannot keep up. Nothing saved and freezes gone: empty for 0.9-1.4 s of 1.8 s
  (about 50 tiles are asked for on the way). Flown before in the same visit: mostly 0-0.5 s.
- Tried and not enough: downloading the route's tiles at the tap (still 0.4-1.1 s empty); a simple overview layer from
  far-out tiles, also loaded ahead (0.2-0.9 s). MapLibre processes tiles again at each zoom level.
- **Works:** one picture of the region under the background. A placeholder picture: no fully empty frame (0 of 26 and
  0 of 32; without it 10 of 25 and 13 of 31), and no more freezing than without it.

### Steps
1. **Hold the building files during the flight** (`city-source.ts`, `use-city-move.ts`): zones and places go in at once,
   `buildings` and `unlisted` when the flight ends. Clearing the old city is never held. A second switch or a removed
   map drops what is held. With reduced motion (the jump) nothing is held.
   - «Де я» lands at zoom 16, where buildings show: they would appear after the landing, later than now.
2. **The region picture** (new `scripts/flight-picture/make.mjs`, like `scripts/readme-pictures`): the app's own background
   style without labels, both cities and the land between, saved as one WebP in `public/`. Aim: under 200 KB (an
   estimate; measured when made). Credits are the ones already shown on the map.
3. **Show it only in flight** (new `features/map/flight-picture.ts`): an image layer under the background, visible below
   zoom 12 and gone before 13, removed after landing so it never shows in normal use.
   - Loaded when the city list opens, or when «Де я» finds another city (there it may come late the first time).
     Kept by the service worker after that. People who never switch city never download it. Offline and not
     saved: the flight is as now.
4. **Tests:** what is held and released, a second switch during a flight, the jump. Then all JS tests, type check, build.
5. **Check in the Browser pane** at 375 px, as above, nothing saved and saved. Targets: no fully empty frame after
   opening the city list; longest freeze under 0.3 s on this PC; coloured no later than the landing.
6. Commit on `ux-fixes`, update the handoff. Deploy only on the user's go.

### Limits
- The picture is blurred close up; at the speed of the flight that should not stand out (to be judged by eye).
- One short hitch of 0.1-0.3 s stays at the start, from drawing the zones. Holding them too removes it, but the
  city would be coloured about 1.5 s after landing.
- A phone is slower than this PC: times there are unknown until tried.
- A third city needs the picture made again.

Built by the main session (Opus 5.5), no subagents: small steps in the same files.

### Result
Built as planned: `landing-gate.ts` (holds the building files), `flight-picture.ts` with `flight-picture.webp` (150 KB)
and its bounds `flight-picture.json`, all in `features/map/`; maker `scripts/flight-picture/make.mjs`; kept by the
service worker (`pwa/basemap-cache.ts`). The picture lies beside the code, not in `public/`, so its name carries a hash.
808 tests pass (7 new), 1 fails on purpose (the CC BY credit); type check and build pass.

Browser pane, 375 px, local Worker, this PC, reduced motion bypassed, first flight after opening the app, background tiles
not saved, city data saved, 0.6 s between opening the list and the tap (2 flights each way):

| | Before | Now |
|---|---|---|
| Longest freeze | 0.70-0.77 s | 0.22 s to Львів, 0.09 s to Вінниця |
| Coloured after the tap | 2.8-3.0 s | 0.64 s to Львів, 0.28-0.31 s to Вінниця |
| Frames in a flight | not counted | 209-239 |
| Picture under the map below zoom 12 | - | every frame |

Also seen: pictures of the flight show land all the way; the layer is gone after landing; a switch back during the flight
ends in the right city with its buildings; the jump (reduced motion) holds nothing; the picture is in the cache.
- **«Де я» to another city:** the buildings were drawn 4.2 s after the tap, 2.4 s after landing (one try; not
  timed before this change). The zones do not show at that zoom, so until then there are no colours.
- Not checked: a real phone, a slow network, how the picture looks in motion, offline.

**Live** as Worker version `002f85ba-5959-4ebd-9dc7-fb9c905c9c99` (commit `92ffb40`); checks and rollback in [session-handoff.md](session-handoff.md).
