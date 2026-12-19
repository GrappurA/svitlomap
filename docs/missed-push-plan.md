# Plan: missed «today changed» push (live 2026-12-17 as `5927bec2`)

**What happened (2026-12-17):** LOE cancelled all outages at 20:09 Kyiv. At 20:10 the Worker queued a
«Графік на сьогодні змінено» push for all five 5.1 phones (their 3rd change push today), and the queue
settled every claim. The user's phone (5.1) showed nothing. Details in
[session-handoff.md](session-handoff.md).

**Why we cannot say more:** a push Apple refuses is settled like a sent one (`push/deliver.ts`), and
the Worker keeps no logs, so the `push refused <status>` line is gone.

**Main suspect:** every change push of one day carries the same tag (`today-changed-<date>`, and
`tomorrow-<date>` for both tomorrow pushes). A new notification with the tag of one still in
Notification Center replaces it, and may do so with no banner or sound. Safari does not support
`renotify`, so a unique tag is the reliable way to make each push alert.

**Done when:** each change push alerts on its own, and the next missed push can be traced in the logs.

## Steps
1. **Keep the Worker's logs.** `[observability] enabled = true` in `apps/worker/wrangler.toml`. The free
   plan keeps 200,000 log lines a day for 3 days; we write far fewer. Logs never hold endpoints, keys
   or lines (already the rule).
2. **One summary line per delivered group** in `push/deliver.ts`: counts of sent, refused, gone,
   failed and expired, plus the message kinds. No phone or line data.
3. **A tag of its own for each change push** in `apps/web/public/push-handler.js`:
   `today-changed-<date>-<n>`, where `<n>` is the push's count, sent in the message, and
   `tomorrow-changed-<date>-<n>`. The first «tomorrow» push keeps `tomorrow-<date>`. At most 3 + 1
   extra notifications a day, so they cannot pile up. Older phones without the count use the old tag.
4. **Tests**: handler tags, the message carrying the count, the summary line.
5. **Check and deploy** on the user's go, from a clean worktree, both the web build and the Worker.
   Then watch `npx wrangler tail svitlomap` or the Logs page during the next change push.

Not in this plan: storing refused pushes apart from sent ones (the logs cover it), raising the cap of 3
change pushes a day (it did not block anything this time).

No subagents: the change is small and touches linked files.

## Live 2026-12-17
Commit `217ed04` on `ux-fixes`, deployed from the main folder right after the commit (clean tree, with
`data/out`) as Worker version `5927bec2`. Live `/`, `sw.js`, `push-handler.js` and data files match the
build; `/api/schedule` answers 200; Оброшине is in `streets.json`.
To go back: `npx wrangler rollback 99cd0ec7` in `apps/worker` (the push queue version).

## Built 2026-12-17
- `wrangler.toml`: `[observability] enabled = true`.
- `push/deliver.ts`: `summaryLine`, logged once per group, also when nothing was left to send. Example:
  `pushes: sent 4, refused 1, expired 1 · today_changed 5, warning 1`.
- `alert-types.ts`: `count` on change messages (`today_changed` always, `tomorrow_changed` when set);
  `schedule-due.ts` sends the record's new `sentCount`.
- `push-handler.js`: `changeTag`; a missing or bad count keeps the old tag.
- Tests: `push-summary.test.ts`, two in `push-handler.test.ts`, counts in `schedule-push.test.ts`.
  686 pass, types clean, web build and `wrangler deploy --dry-run` fine.
- Not checked: a real iPhone. Phones only get the new handler once their service worker updates;
  until then the old tags stay (the count is ignored).

## Open question for the user
Did the «О 20:30 вимкнуть» warning arrive at about 20:00? Warnings already use a tag of their own. If it
arrived, that supports the tag cause; if not, look at the phone's Focus and notification settings first.
