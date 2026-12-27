# Full-screen «installing the update» with a percentage (APPROVED and LIVE 2026-12-27)
User: after the tap on «Оновити застосунок» «the map goes white, no colors, no buildings»; wants an all-screen spinner saying the update is being installed, with a percentage.
Follows the spinner in [update-button-plan.md](update-button-plan.md).

**Done when:** from the tap until the coloured map is drawn, the user sees one steady screen with a rising percentage, never a white map, and never gets stuck on it.

## Why the map goes white
The tap makes the new version take over and reloads the page. The page then starts from nothing: app code, map engine, saved city files, drawing. The white map is that gap.
Our screen has to survive the reload, so it must be plain HTML in `index.html`, shown before the app's code runs.

## What people see
- The whole screen navy, a large turning yellow ring with the percentage inside, under it white «Встановлюю оновлення…».
- It appears at the tap, stays through the reload, and fades into the ready map. Only after a tap on the update button, not at an ordinary start.

## The percentage: real steps, not a timer
| Reached | Percent |
|---|---|
| Tapped | 0 |
| New version took over, page reloading | 15 |
| New page open | 25 |
| App code running | 40 |
| Map engine ready | 60 |
| City zones read (if the city's data is new: by downloaded bytes) | 60-90 |
| Coloured map drawn | 100, then it fades |

It moves in steps, smoothed between them, and never goes back. The file download before the tap keeps its own pill.

## Safety
1. The coloured zones are the end; it does not wait for the background map, the hours or the building files, so it also works offline.
2. It always goes away: 15 s after the reload at the latest, showing whatever is ready. If the new version does not take over in 10 s, the button comes back, as now.
3. A failed load shows the existing «load failed» message above it. The mark that an update is running is dropped after 30 s, so an old one never covers an ordinary start.
4. «Reduce motion»: the ring stands still, the percentage still moves. Screen readers hear the text once, not every percent.

## Steps
1. `state/update-screen.ts`: pure steps, percent and time limits, tests.
2. `index.html`: the screen, its small style and the early script that shows it when the mark is there. `app/update-screen.ts`: moves the percentage and removes the screen.
3. Report the steps from `register-sw.ts` (tap, take over), `main.tsx`, `use-maplibre.ts` (engine, zones drawn) and `load-progress.ts` (bytes).
4. The button's «Оновлюю…» state goes: the screen covers it.
5. Tests, type check, build; real updates in headless Edge at 375 and 320 px with a slowed processor: saved data, new city data, offline, a new version that never takes over, a broken load,
   an ordinary start. Pictures every 100 ms to prove no white moment, and the time from tap to map measured before and after: the screen must not slow the start.
6. On `claude/gav-warning-da8dce`: check the live version, deploy, merge into `ux-fixes`.

No server, database or map data changes. No subagents: the pieces depend on each other. Rollback: Worker version `7c222a4b-153f-47ed-80f0-2438285d6a7f`.
Limit: the version on the phone at the tap starts the screen, so people first see it at the update AFTER the one that brings it.

## Result, 2026-12-27
**Live as Worker version `340aea6a-138b-4f43-b8df-f6a0addd8d89`** = `712e53a` on `claude/gav-warning-da8dce`. Pure steps `state/update-screen.ts`, drawing `app/update-screen.ts`, end of the update `features/map/zones-drawn.ts`,
markup, style and the 15 s limit in `index.html` (`update-guard`).
- Real updates in headless Edge: saved data (375 and 320 px), new city data, offline, reduced motion, a version that never takes over (the button came back after 10 s), a broken load (its message shows above the screen), an ordinary start (no screen). No white picture in any of them.
- Time from tap to finished map on this PC with its graphics card: about 3.8 s, the same with the screen drawn or not. The colours are there up to about 0.6 s before 100%, then the fade takes 0.4 s.
  With the processor slowed 4 times it took 7-12 s, also without the screen.
- Fixed on the way: a still newer version finishing its download closed a running screen; the 15 s limit of an earlier load could hide the screen of a new tap.
- Not checked: a real phone.
- **Second update for the user to see it:** commit `f776c01`, removing Вінниця's grey-buildings line (user, 2026-12-23). Live as `735f4d63-7c2d-4b9e-98bc-969186518cfc` after the user updated to `340aea6a`.
