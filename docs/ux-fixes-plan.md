# UX fixes plan (round 7)

Status: **approved by the user and built 2026-12-15 on branch `ux-fixes`. Live since 2026-12-15; points 3 and 5
still need a try on a real iPhone and Android.**
From the user's six points plus a phone screenshot of «Мої лінії». Web app only: no Worker or
database changes.

Answers from the user (2026-12-15): no grilling; top row 60/40; credits show only the ⓘ; picking
the підчерга by hand appears only when the address lookup fails.
Points marked **(default)** were not discussed: they are my choice and easy to change.

## 1 and 2. Top row
- Search takes 60%, «Мої місця» 40%.
- Search reads «🔍 Вулиця, будинок» (shorter, so it fits at 320 px).
- «Дім» becomes «Мої місця». It still flies the map to the home address. **(default)**
- Same name everywhere: the panel is «Мої місця», and one saved item is «адреса», not «лінія»
  («Додати адресу», «Адресу не видалено…»). «Місце» alone is not used for it, because
  «Додати місце» already means a charging place. **(default)**
  Covers alert, privacy, report and push texts. Code names (`SavedLine`, `features/lines`) and
  stored data stay, so nobody loses saved addresses.

## 3. Keyboard never covers the field or its button
Cause: panels are pinned to the bottom of the page, and phones open the keyboard over the page
without shrinking it.
- One shared fix for every panel (address search, adding an address, feedback, new place):
  while the keyboard is open the panel sits right above it and is no taller than the space left.
- When a field gets focus, the panel scrolls so the field and its submit button both show. If
  both cannot fit, the field wins.
- The street step has no submit button (you tap a street), so there the field goes to the top
  and the matching streets show under it.
- «Знайти» becomes yellow like the other main buttons, and moves right under the house number,
  above the suggested numbers, so suggestions cannot push it away.

## 4. Map credits (ⓘ)
- Always closed when the app opens; nothing is remembered.
- A tap on ⓘ opens it. A tap anywhere else, map included, closes it; that tap also does its
  usual job. Links inside still work.
- Known trade-off, user's choice: OpenStreetMap's guidelines ask for credit that is visible at
  the start. If they or a user object, add a small «© OpenStreetMap» label beside the ⓘ.

## 5. Point on the map only by press and hold
- Hold for half a second to set the point; it appears while the finger is still down, with a
  short vibration where the phone supports it (not iPhone).
- Moving the finger or adding a second one cancels it, so dragging and zooming never set a point.
- A tap on empty ground only closes an open popup. Taps on buildings and places stay the same.
- Holding on a building or place also sets the point, without opening its popup. **(default)**
- On a computer: hold the mouse button, or right-click. **(default)**
- Adding a charging place still uses a single tap: there the user was asked to tap. **(default)**
- The hints in «Де зарядитись» and the address result change to «натисніть і утримуйте».

## 6. «Мої місця» panel
**Report buttons.** «є світло» gets a pale green fill with dark green text, «немає» pale red with
dark red text. Pale, because white text on our map green is too hard to read. Same component, so
building popups and socket reports get the colours too. **(default)**

**Delete.** «🗑 Видалити»: white, with a darker red text and border, so it does not look like
«немає». The «Так, видалити / Ні» question stays; «Так, видалити» is solid dark red.

**Adding an address.** Replaces the form with a name and a підчерга list:
1. «+ Додати адресу» under the list opens the form in the same panel, in place of the list.
   With nothing saved yet, it opens straight away.
2. Street, then house number: the same fields and suggestions as address search.
3. The підчерга is found automatically and shown: «вул. Х, 5 · підчерга 3.1», with «Змінити».
4. Name: «Дім» and «Робота» buttons, or your own text. Then «Зберегти».

- «Зберегти» in address search jumps to step 4 with the address filled in.
- The підчерга list appears only when detection fails: street or house not in LOE's list, no
  internet, server busy or failing, or no підчерга in the answer. A mistyped house number only
  asks to check it.
- Address search gets the same rule, so its «Підчерга вручну» no longer shows all the time.
  **(default)**
- Gain: an address saved this way usually has its point, so «світло повернулось» alerts work.
  One saved by hand gets schedule alerts only, as now. Already saved items are not changed.

## Small changes while building
- After a search the house suggestions hide, so the answer is not pushed off the screen. Typing
  brings them back.
- The answer closes the keyboard. The button after choosing a підчерга by hand is «Далі», because
  «Зберегти» comes after the name.
- The privacy text in «Про застосунок» now also says the server keeps the підчерга of an address
  with alerts on (it always did).

## Steps
0. Branch `ux-fixes` from `schedule-alerts` (the live code). Another session committed there on
   2026-12-15: check that none is still editing this folder before starting.
1. Top row and naming: `HomeTop.tsx`, `home.css`, texts in `features/lines`, `about-text.ts`,
   `report-text.ts`, `push-handler.js`.
2. Keyboard: new `app/keyboard-inset.ts` (pure sizes), `app/use-keyboard.ts` (listens to
   `visualViewport` and focus), `sheet.css`; button order in the search form.
3. Credits: new `features/map/credits-control.ts`, used by `map-setup.ts`.
4. Hold: new `features/map/press-hold.ts` (pure rules) and `use-map-hold.ts`; `use-map-tap.ts`
   loses its point picking; hint texts. The tap that follows a hold is ignored. iPhones send no
   long-press event to web pages, so we time the touch ourselves.
5. Panel: colours in `report-buttons.css` and `lines.css`; split the lookup out of
   `AddressSearch.tsx` into `use-address-lookup.ts` and `AddressPicker.tsx`, used by search and
   by the new add form; `LineForm.tsx` keeps only the name step.
6. Tests for the pure parts (keyboard sizes, hold rules, when the manual list shows), updated
   text tests, full test run, type check, build.
7. Browser check at 375 and 320 px: all six points, plus saving from search and the manual
   fallback. The Browser pane has no on-screen keyboard, so point 3 and the hold need a try on a
   real iPhone and Android before they count as done.
8. Update `decisions.md` and the handoff. Deploy from a clean tree only after the user says so.

No subagents: the steps share the same few files.

## Follow-up: «Відгук» gets selected (LIVE 2026-12-21 as `082c8a60-da13-43e5-b53f-772d3f13e315`, commit `cd7ed4b`; not tried on a real phone)
User, 2026-12-21: «remove 'vidguk' selecting».

**Cause (from the code, not reproduced on a phone):** the map and its credits have `user-select: none` (`map.css`),
but the controls lying over the map do not. A long press on or near them can highlight their text.

**Fix**, `apps/web/src/app/home.css` only: no text selection, no iPhone long-press menu and no tap flash for `.map-buttons`
(«Відгук», «Де я»), `.home-top` (search row, legend, schedule line) and `.cta` («Де зарядитись»). All of them, because on
«Відгук» alone the selection would jump to the next text. Taps, the press animation and text in panels stay as they are.

**Check:** web tests, build, computed styles and a tap on each button in the Browser pane at 375 px. The long press itself
needs a real phone. Then one commit; deploy on the user's go (web only; rollback `1ba3af89-574b-481f-9916-2fbda12725ab`).
