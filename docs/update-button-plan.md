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

# Yellow spinner while an update downloads (APPROVED and LIVE 2026-12-27)
User: «add some like yellow spinner in apps colors when update is downloading». Today the download (about 2 MB) is silent; the button appears only after it.

**Done when:** a new version downloading with the app open shows the spinner, which then becomes «Оновити застосунок».

## Rules
1. Same spot and size as the update button: a navy pill, a small turning yellow ring, white text «Завантажую оновлення…». It is not a button.
2. Home screen only. Never on the very first install, and not when a downloaded version is already waiting.
3. Download done: the yellow button takes its place. Download failed or offline: the pill goes away, no error; the app tries again as it does today.
4. After the tap, «Оновлюю…» gets the same ring in navy, since yellow is invisible on the yellow button.
5. With «reduce motion» on, the ring stands still. Screen readers read the text only.

## Steps
1. `state/app-update.ts`: a new state `downloading`, with tests (done, failed, already waiting).
2. `app/register-sw.ts`: follow the new version's download, also one that began before the app was listening.
3. `app/UpdateButton.tsx` and `home.css`: the pill and the ring, plain CSS.
4. Tests, type check, build; two builds served in a browser at 375 and 320 px with a slowed download.
5. Commit on `claude/gav-warning-da8dce`, merge into `ux-fixes`. Approval of this plan covers the deploy too, if the user says so.

No subagents: three small files. No Worker, database or map data changes.
Limit: a fast connection shows it for a second or less. People see it from the deploy after this one.

## Result (2026-12-27)
Live as Worker version `85e2efc2-d8bc-4904-9c19-94b6cc2d0c83`, commit `8502bf8`. As planned, plus one fix: the update plugin stops listening after the first update it sees, so after a failed download
a later good one never gave a button. `app/follow-downloads.ts` now reports the finished download itself. Checked in headless Edge with real updates: first install, failed
download, slowed download at 375 and 320 px, reduced motion, tap and reload. Not checked: a real phone.
