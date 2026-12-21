# Map speed plan (approved 2026-12-20 «Build it»; built and committed 2026-12-21, step 5 dropped, not deployed)

User, 2026-12-20: «Any map loading / flight performance tweaks we can implement?», then «Write the plan».
Follows [performance-plan.md](performance-plan.md), feature 5 in [next-features-plan.md](next-features-plan.md)
and [city-switch-plan.md](city-switch-plan.md). Download sizes stay as they are: this is about what the phone does
with the files, and in which order.

## What was found (from the code; the gain of each step is not measured yet)
- `use-maplibre.ts` adds our layers on MapLibre's `load` event, which also waits for the first background tiles. On a
  slow network saved zones can be ready and not drawn.
- The labels become Ukrainian (20 layers) and 3D buildings are hidden after `load`, so tiles that were already
  processed are processed again.
- Outside Safari, MapLibre has one worker for our files and the background tiles together, so they queue behind each
  other. `load-city.ts` reads all saved files at the same time, with no order between zones and buildings.
- Buildings show from zoom 14, but the app opens at 13, so up to 16 MB of data per city is processed before it can be seen.
- `index.html` has no early connection to OpenFreeMap: the style is asked for only once our JavaScript runs.

Reading and indexing one file, Node on this PC, nothing else running, median of 7 (a phone is several times slower):

| File | Львів | Вінниця |
|---|---|---|
| Zones | 107 ms (4.6 MB) | 35 ms (2.1 MB) |
| Coloured buildings | 145 ms (6.3 MB) | 43 ms (2.7 MB) |
| Grey buildings | 259 ms (9.4 MB) | 243 ms (11.4 MB) |

## Steps
1. **Measure before.** A script in the repo, `scripts/measure-map/` (the earlier ones were lost with their sessions):
   headless Edge, 375 px, 4x slower CPU, slow 4G, run against the local build. Five runs of each case, median and range:
   - first visit; saved open; saved open with background tiles slowed down;
   - picker switch each way and «Де я» to the other city, saved (reduced motion bypassed in the page only);
   - first zoom from 13 to 15 after a saved open.

   Recorded: zones drawn, coloured and grey buildings drawn, longest freeze, frames in a flight.
2. **Style ready before the map is made** (`basemap-labels.ts`, `map-setup.ts`): pure functions change the style JSON
   (Ukrainian labels, 3D buildings hidden, place for our layers). The plain offline background keeps working.
3. **Our layers on `style.load`** (`use-maplibre.ts`), listened to once, instead of `load`.
4. **Order of saved files** (`load-city.ts`): zones and places are handed over first, then coloured buildings, then
   streets, then grey buildings. The zones must be in the map before the buildings are handed to it (`city-source.ts`).
   A switch in the middle still cancels everything that is left.
5. **DROPPED by the user (2026-12-21, «Drop step 5»; the code was removed).** Buildings wait until they are needed (new `features/map/near-gate.ts`, beside `landing-gate.ts`): they go to the
   map once the zoom passes 13.5, coloured first, and then stay. Files are still downloaded and saved as now.
   - Both gates must be open: no flight under way and near enough.
   - The gate opens at once when the map is sent to zoom 14 or nearer (search, saved place, «Де я»), not when it arrives.
   - After a switch that lands at 13, buildings wait for the next zoom in.
6. **Earlier connection** (`index.html`): `preconnect` to `tiles.openfreemap.org` and a preload of the style. Check
   that the style is downloaded once, also on the very first visit; if it is not, keep only `preconnect`.
7. **Tests:** style changes (labels, 3D, offline style), order of files, a switch half-way, both gates together, a file
   replaced while it waits. Then all JS tests, type check, build.
8. **Measure after**, same script and cases, and check in the Browser pane at 375 px: colours, stripes, taps, reports on
   both kinds of building, marking a house, picker both ways, «Де я» and «Повернути».
   Each step is its own commit, so one that does not help can be taken out.
9. Result into this file, handoff updated. **Deploy only on the user's go** (web only, no migration).

## Done when
- Saved open with slow background tiles: zones are drawn without waiting for them.
- No case is slower than before beyond the spread of the runs, except the first zoom in.
- First zoom in: coloured buildings within 1 s on the 4x slower CPU. If it misses, step 5 changes to «load when the map
  has been idle for a moment» and is measured again.
- The longest freeze in a flight is no worse than now.

## Risks
- Step 5 trades work at the start for a possible short wait at the first zoom in. The zones fade out between 14 and 15,
  so a late building file would leave pale ground for a moment.
- `style.load` comes earlier than `load`, so code that gets the map may run before the background is drawn. Moves,
  popups and reports are checked for this in step 8.

## Not in this plan
Decided after the numbers of step 8:
- Two MapLibre workers on phones with enough cores: less waiting, more memory.
- Lower map resolution during the flight: smoother on weak phones, but the change itself may cause a hitch.
- Buildings pre-cut into map tiles: the phone would read only what is on screen. Best for «Де я» (buildings came 2.4 s
  after landing in one try). Changes the import, offline storage and loading; needs its own plan.

The flight's duration, easing and picture stay as they are.

## Who builds
Main session (Opus 5.5), no subagents: steps 2-5 touch the same few files. A real phone is not covered by any step
here; the user tries it after the deploy.

## Final result (2026-12-21)
Built: steps 2, 3, 4 and 6 (`base-style.ts`, `basemap-labels.ts`, `map-setup.ts`, `use-maplibre.ts`, `load-city.ts`,
`index.html`), tests in `apps/web/test/map-start.test.ts`, measuring script `scripts/measure-map/`. Step 5 was
measured in two versions (below, kept as history), each slower somewhere, and the user dropped it.

**Old (`9543fed`) against new, 5 runs each in turns, 4x slower processor, ms, median (range):**

| Case | Before | After |
|---|---|---|
| Saved open: zones drawn | 30404 (30329-30467) | 11420 (8611-12283) |
| Same, no background saved | 30325 (30312-30380) | 7823 (5485-7878) |
| First visit: zones drawn | 17394 (16724-17765) | 17308 (16787-17689) |
| First visit: all saved | 33260 (31749-33575) | 32672 (31355-33073) |
| First zoom in: coloured buildings | 1309 (1123-1426) | 1167 (945-1195) |
| First zoom in: longest freeze | 243 (201-319) | 250 (202-250) |
| Switch to Вінниця: zones / freeze | 2025 / 736 | 2037 / 778 |
| Switch to Львів: zones / freeze | 3655 / 1715 | 3515 / 1694 |
| «Де я» to Вінниця: buildings / freeze | 11225 / 806 | 11024 / 757 |

Judged by «Done when» without step 5: saved open no longer waits for the background tiles (30 s → 11 s; an earlier
run of the same build gave 4.5-5.5 s, so the gain is 2.7x to 6x, with more spread than the other cases); no case is slower
beyond the spread; the longest freeze in a flight is the same. The old build's 30 s is still not understood (see below).
Full log: `measure-final.log` in the session notes folder, not in the repo.

**Style download (step 6), cold first visit, Edge over the protocol:** the style `liberty` is requested once (by the
preload); the app's own fetch is answered from that cache (`fromCache=true`). So the preload stays.

**Browser pane at 375 px, local app (`wrangler dev`):** first visit, picker both ways (Вінниця drew its zones, then the
background; back to Львів), zoom to buildings and dots, place popups open, address search finds «Городоцька, 11» with its
підчерга, no console errors seen. **Not checked:** colours other than grey (the local database has no schedule), reports
on a house and on a place beyond their «allow location» message, marking a house, «Де я», «Повернути»: all need the
phone's location, which the pane cannot give. The user tries them on a phone after the deploy.

## History: first measurements, 2026-12-20 (with step 5)
Medians of 5 runs, old and new build in turns, 4x slower processor (ms; range in brackets):

| Case | Before | Step 5 «near» | Step 5 «near or idle» |
|---|---|---|---|
| Saved open: zones drawn | 30348 (30319-30446) | 4783 (3205-4984) | 4514 (3174-5705) |
| Same, no background saved | 30339 (30243-30416) | 4252 (3244-4450) | 4451 (3075-4912) |
| First visit: zones drawn | 16533-17026 | 17371 (16223-17449) | 16773 (16395-17312) |
| First visit: all saved | 32017-32997 | 29012 (28517-29256) | 31825 (31452-32587) |
| First zoom in: coloured buildings | 976-1084 | 10140 (7377-10387) | 1186 (1128-1474) |
| First zoom in: longest freeze | 229-243 | 3195 | 271 |
| Switch to Вінниця after opening: zones | 1503-1897 | 2168 | 8415 (3489-9762) |
| Same, longest freeze | 535-722 | 778 | 3368 |
| Switch to Львів: zones | 3121-3540 | 3506 | 3690 |
| «Де я» to Вінниця: buildings | 8095-11152 | 11642 | 10418 |

Before has two values where it was measured in both comparisons.

- **The old build's 30 s is not understood.** It only happens in a browser that has opened both cities: after
  only Lviv it was 2.8 s. During the wait no request is made, and MapLibre fires `load` late. A real phone may never
  see it. At normal speed the saved open is 2.8-3.8 s before and about 1.0 s after (single runs).
- **«Near» alone:** buildings are processed only at the zoom in: 2.0 s at normal speed, 10 s at 4x (was about 1 s).
- **«Near or idle»:** a switch made while Lviv's buildings are still being processed waits for them. At normal speed
  the switch right after opening is about 1.1 s in all three builds (2 runs each), so it shows only on a slow phone.
- Flights and «Де я» are as before within the spread, apart from the switch above.

