# Install guide (approved and built 2026-12-15, not deployed)

Requested 2026-12-15: help people put SvitloMap on the home screen, on Android and iPhone, with
the guide chosen by the phone's system and real screenshots.

**Done when:** `svitlomap.online/install` and an in-app button open the right guide for the phone,
Android Chrome installs from our button, and the steps match a real iPhone and a real Android.

## Today
The app can be installed (manifest, icons, service worker), but nothing offers it. The only hint
is one sentence shown to iPhone users who try to turn on alerts (`alerts/alert-text.ts`).

## What each person sees
| Opened in | Guide |
|---|---|
| Android, browser offers installing (Chrome and many others) | «Встановити» button, then the system's own confirm window |
| Android, no offer | Screenshots: menu ⋮ → «Додати на головний екран» → «Установити» |
| iPhone, iPad | Screenshots: «Поділитися» → «На початковий екран» → «Додати» |
| Built-in browser of Telegram, Instagram, Facebook, where it can be recognised | "Open in Safari / Chrome first", with a «Скопіювати посилання» button |
| Computer | Short text and the link to open on a phone |
| Already opened from the home screen | No button; `/install` just opens the map |

## Rules
1. A small «На головний екран» button under the schedule line, only when no panel is open and
   the app is not running from the home screen. If «Оновити застосунок» is showing, that wins.
2. It has a close button, which hides it for good on that phone. «Про застосунок» always keeps a
   link to the guide.
3. `/install` opens the same guide over the map. This is the link to share.
4. The system is detected automatically; a small iPhone / Android switch fixes a wrong guess.
5. An iPhone keeps the home screen app's data apart from Safari's, so saved addresses do not move
   over. The iPhone guide says to install first, then save addresses.
6. Each step has its text next to the picture, so it works offline and for screen readers.
7. Screenshots are WebP and load only when the guide opens. They stay out of the offline
   download (`globPatterns` does not match WebP), so the first visit does not get heavier.

## Screenshots (`docs/install-screenshots/`)
Kept on this PC only (gitignored): 13 MB, and one shows the user's own apps. The small cuts the app
uses are in git, in `features/install/pictures/`.

**Android: done 2026-12-15**, in a temporary emulator (Android 17, Chrome 149, Ukrainian), from the
live site. Steps: ⋮ → «Додати на головний екран» (cut off in the menu) → «Установити» → if asked,
«Додати на головний екран» again → icon.
- Checked there: Chrome offers the install to the page, and calling it from the page opens
  «Установити додаток», so our own «Встановити» button is possible. The icon then opens
  SvitloMap full screen, without the browser bar.
- The emulator has no Google account, and it got a Chrome shortcut (small Chrome badge on the
  icon). A normal phone may install a full app instead and skip the third window, so that step is
  worded "if asked".

**iPhone: `IMG_1067` and `IMG_1069` to `IMG_1071`**
- The site (1069) and the icon (1067) are ready.
- The Share menu (1070) and the confirm screen (1071) are in Russian. At the user's request the
  labels are redrawn in Ukrainian (`scripts/install-guide/labels.py`) instead of a retake. The
  originals are unchanged, and so are the old cuts in `cropped/`, which the app does not use.
- Names come from [Apple's Ukrainian guide](https://support.apple.com/uk-ua/guide/iphone/iph42ab2f3a7/ios):
  «Поширити», «На Початковий екран», «Додати», and the «Відкрити як вебпрограму» switch of newer
  versions. Not found there, so ours: «Знайти на сторінці», «Розмітка», «Скасувати».
- In this Safari, Share is in the bottom bar. Where it is behind «…», the text says so.

**`cropped/`** holds all eight without the status bar, so no clock shows (user's request); originals
are kept. Crop from the top: iPhone 96 px (Share and confirm 116), Android 130. Still to do: mark
the place to tap and compress. Wording follows the screenshots.

## Steps
1. `features/install/platform.ts`: pure detection of system, built-in browser and installed state,
   with tests. `alerts/push-browser.ts` then uses it instead of its own iPhone check.
2. `state/install-prompt.ts`: keeps Chrome's install offer, which can arrive before the app draws;
   with tests.
3. `features/install/{InstallSheet,InstallSteps}.tsx`, `install-text.ts`, `install.css`.
4. `app/InstallButton.tsx`, the `install` panel and `/install` in `App.tsx`, a link in
   `AboutSheet.tsx`, and a link to the guide from the iPhone alert hint.
5. Crop and add the screenshots.
6. Tests, type check, build; check every guide in a browser at 375 and 320 px with faked systems.
7. The user tries it on a real iPhone and Android. Deploy only after the user says so, from a
   clean tree that includes `88991fc` and the current `data/out`.

Steps 1 to 4 can be built before the iPhone retakes arrive.
No subagents: one small feature. No Worker, database or cost changes.

## Result (2026-12-15)
Steps 1 to 6 are built; nothing is committed or deployed. 653 tests, type check and build pass.
Changes from the plan: phone detection is in `state/platform.ts` (features do not import each
other), the browser's offer is caught in `app/catch-install-offer.ts`, and «Про застосунок» hides
its link inside the installed app.

Checked in headless Edge with faked phones, 375 and 320 px: both guides, the switch, Instagram's
browser, a computer, a faked install offer, closing the button for good, `/install` in the installed
app. The link from the iPhone alert hint works too. Not checked: a real iPhone or Android, real Telegram.

**Before going live**
1. A look at the iPhone guide by someone with an iPhone in Ukrainian. To change a picture, edit
   the scripts and run `python scripts/install-guide/pictures.py` from the project root; cut and
   ring positions are fixed, so a screenshot from another phone needs new numbers.
2. The user tries it on a real iPhone and Android.
