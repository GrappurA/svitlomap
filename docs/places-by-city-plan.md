# «Мої місця» by city (LIVE since 2026-12-25)

Requested 2026-12-25: «add 'my places' by city».

**Done when:** with addresses saved in two cities, «Мої місця» shows them under city headings, the open
city first; with one city nothing gets harder to read; no saved address or alert is lost.

## Today
One list in the order of saving, all cities mixed. Each card has a small line with its city; on a card
of another city that line is a button, «Вінниця · відкрити місто». Every saved address already
stores its city (`city`, missing = Львів), so no stored data has to change.

## Rules
1. Addresses are grouped by city, each group under a heading with the city's name.
2. The open city's group comes first, the others follow in the order of the city picker. Inside a group the
   order stays the order of saving.
3. All cities stay visible (decision Q8 in [next-features-plan.md](next-features-plan.md)): nothing is folded or filtered away.
4. The heading of another city has one button, «Відкрити місто», which does what the card's line does today.
   The city line on the cards goes away.
5. An open city with no saved addresses gets no empty group.
6. Addresses of a city that is hidden on this phone come last, under the city's name, without the button; a city
   the app does not know is called «Інше місто».
7. «Сьогодні / Завтра» stays one switch for all groups, and «+ Додати адресу» still adds to the open city.

Not included: moving an address to another city, sorting by hand, folding groups, a city filter.

## Steps
1. `features/lines/line-groups.ts` (new, pure): saved lines + open city + active cities -> ordered groups
   `{ id, name, canOpen, lines }`.
2. `features/lines/LineGroup.tsx` (new): heading, button and the group's cards. `SavedLines.tsx` draws the groups.
3. `LineCard.tsx`: remove the city line and `onCity`; `line-city.ts`: remove `cityTag`, if nothing else uses it.
4. `lines.css`: the heading's style.
5. Tests: order, one city, lines without a city, a hidden and an unknown city; move the `cityTag` tests.
6. Check in the app at 375 px with addresses in Львів and Вінниця: headings, «Відкрити місто», «Завтра», delete.
7. Deploy only after a separate yes.

## Where to build
On a new branch from `claude/loe-empty-schedule-bcf886` (its docs say its code is live), in its own worktree. Not from the
main folder: its uncommitted code holds Чернівці, which is on hold.

Small, connected change: one session, no subagents. No database, Worker or push changes.

## Result, 2026-12-25
Built as planned in the worktree `.claude/worktrees/places-by-city`, branch `claude/places-by-city` (from `0a568fa`). `cityTag` is
gone; the picker's own order (`citiesByDistance`: nearest first when the phone's place is known) sorts the other cities.
All 1,077 tests and the type check pass. Checked in the app at 375 px with made-up hours and addresses in Львів (one without a
city), Вінниця and hidden Полтава: headings, order, «Завтра» with hours in one city only, «Відкрити місто», delete.
Not checked: a real phone, live hours, alerts on a real address, dark or large text settings.
**Deployed 2026-12-25** on the user's go as Worker version `5e728e72-02ba-45c0-a4c0-9c52e9379a12` (commit `9a35420`, not pushed); app code only, no
database writes. Checked live: the new files, the map data equal to the previous version's, two temporary addresses under their city headings,
hours of the four Svitlobot cities fetched on schedule (Lviv: still nothing published by LOE).
Rollback: `npx wrangler rollback af542ac5-ded6-4b6e-9229-3e202e081463` in `apps/worker`.
