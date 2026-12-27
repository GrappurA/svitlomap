# Two question zones in the charging place popup (APPROVED and LIVE 2026-12-27)
User: tapping a place shows two zones split by a grey line: «sockets work?» yes / no, and «is there free space?» yes / no, each with its two buttons in one line.
Follows [full-places-plan.md](full-places-plan.md). Read as the popup of a **charging place**: ordinary houses have no sockets or seats and keep «є світло / немає».

**Done when:** a place's popup shows both zones at 320 and 375 px, and each answer is stored and shown on its own.

## What people see
    Маршрут
    ─────────────────────────
    Розетки працюють?
    [   Так   ]  [   Ні   ]
    ─────────────────────────
    Є вільні місця?
    [   Так   ]  [   Ні   ]

- A thin grey line above each zone. «Так» pale green, «Ні» pale red, as the report buttons are now.
- They replace the two long stacked socket buttons, «Ви тут? Повідомте:» and the small «немає місць» / «вже є місце» button.
- An answered zone shows «Дякуємо!» in place of its buttons; the other zone stays. Later the answered zone hides until it can be used again, as now.

## Rules
1. Sockets: «Так» = on, «Ні» = off. Nothing else changes.
2. Seats: «Ні» = full, as now: grey «немає місць, 5 хв тому», lower in «Де зарядитись», 45 minutes.
3. Seats, «Так»: clears «немає місць», and **new:** shows grey «є місця, 5 хв тому» for 45 minutes. Without it the tap would seem to do nothing. The list order does not change for it.
   This replaces the old rule that the app never says «є місця»; it is said only when a person reported it.
4. Being within 300 m, the limits and the colours stay as they are.

## Steps
1. `packages/shared/src/report-state.ts`: `ReportedPlace` also tells about a fresh «є місця» report; tests.
2. `app/report-text.ts`: the note for both answers. `PlacePopup.tsx`: `ReportButtons` twice, each in a zone. `CrowdButton.tsx` goes; `crowd.css` keeps the note and gets the zone line.
3. `PlaceItem.tsx`: the same note in «Де зарядитись».
4. Tests, type check, build; the popup in a browser at 320 and 375 px against a local Worker: both answers, one answered, both answered, a full place.
5. On `claude/gav-warning-da8dce`: check that the live version is still ours, deploy, merge into `ux-fixes`.

No server, database or map data changes: the Worker already takes both seat answers. No subagents: a few small files. Rollback: Worker version `85e2efc2-d8bc-4904-9c19-94b6cc2d0c83`.

## Result (2026-12-27)
Live as Worker version `7c222a4b-153f-47ed-80f0-2438285d6a7f`, commit `90fca80`. `ReportedPlace.full` became `seats` (value and time), and `ReportButtons` got `zone` in place of `stacked`.
**Added beyond the plan,** found at 320 px: a popup too tall for the free space was moved off the bottom of the screen (an older fault); it now hangs from the top (`popup-fit.ts`).
«Відгук» is hidden while any map popup is open, houses included, because it covered an answer button.
Checked in headless Edge against a local Worker at 375 and 320 px: both answers, one and both answered, a full place, every button free to tap. Not checked: a real phone; no report was sent to the live site.
Seen once: `schedule-push.test.ts` «goes out in quiet hours» failed on the order of two pushes, then passed 6 of 6. Not related, not fixed.
