# Update button (approved and built 2026-12-15, live as version `2cc4d085`)

Requested 2026-12-15: a small button that tells people a new version is ready and applies it.
Grilling offered and declined.

**Done when:** with the app open, a new build makes «Оновити застосунок» appear on the home
screen; a tap reloads into the new version, with saved lines kept.

## Today
A new version downloads in the background and waits until the app is fully closed
(`registerType: "prompt"`, `app/register-sw.ts`). Nothing tells the user it is waiting.

## Rules
1. A small yellow pill, «Оновити застосунок», centred under the schedule line at the top.
2. Home screen only: hidden while a panel is open, so nobody loses a half-filled form.
3. Shown only once the new version is fully downloaded, so it also works offline.
4. A tap disables it, shows «Оновлюю…» and reloads into the new version. If nothing happens
   in 10 s, it becomes tappable again.
5. Never reloads on its own. No close button: it is small, and ignoring it keeps today's
   behaviour (the new version starts after a full close). If the app is open in several tabs,
   updating one can reload the others.
6. Update checks stay as they are: at start and each time the app is shown again.

## Steps
1. `state/app-update.ts`: a small store (none / ready / updating) with no browser code, so it
   can be tested.
2. `app/register-sw.ts`: report a waiting version to the store (`onNeedRefresh`); on a tap, tell
   the waiting worker to take over, and reload once on `controllerchange`. The reload is ours
   because the plugin skips it when the page was opened without a service worker (first visit).
3. `app/UpdateButton.tsx` and its style in `app/home.css`; shown from `App.tsx` inside `HomeTop`
   when no panel is open.
4. Tests for the store (ready, tap once, timeout); full test run, type check, build.
5. Local check with two builds in a browser: button appears, hides under panels, tap loads the
   new build, saved lines stay; narrow phone width. The Browser pane has a known service worker
   problem; if it blocks this, use Chrome with the user's OK.
6. Commit only these files: the folder holds other uncommitted edits. Deploy from a clean tree
   only after the user says so.

No subagents: it is a small change in a few files. No Worker or database changes.

## Rollout
The version live now has no button. People get it after one more full close and reopen; the
button first appears to them at the deploy after that.

## Result (2026-12-15)
Steps 1 to 6 done as planned, then deployed at the user's request. 607 tests, type check and build pass. Checked in
headless Edge by serving one build, then a changed one: no button on first install; it appears
when the new build is waiting, hides under a panel, fits at 375 and 320 px; a double tap gives
one reload into the new build with local storage kept; it also works with the server off.
Not checked: a real Android or iOS installed app, and several open tabs.
