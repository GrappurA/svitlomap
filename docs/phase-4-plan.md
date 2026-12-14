# Phase 4 plan: timers and return alerts (approved 2026-12-14)

**Done when:** two phones report power back near a saved address and a third phone gets a
notification.

## Rules (agreed with the user)
- Timer: saved lines and building popups count down to the scheduled return, labelled
  «очікується». It never notifies.
- Confirmed return: 2 devices within 30 minutes and 300 m, same subqueue, and only where power
  was known off (a current or recently ended outage, or confirmed «немає»).
  Rule: `packages/shared/src/return-rules.ts`.
- One alert per line and subqueue for each outage: send only if `offAt` is later than the last
  alert.
- Only lines saved from an address with a mapped building. Older saved lines must be added again.
- The server keeps the building point only while alerts are on; the app says so. Line names never
  leave the phone.
- iPhone: alerts need the app on the home screen.

## Design
- Contract and limits: `packages/shared/src/alert-types.ts`.
- Worker: tables `alerts` and `alert_sent`; `GET /api/push-key`, `POST /api/alerts`,
  `POST /api/alerts/off`. An accepted power «є» report triggers sending in the background.
- Push endpoints are accepted only for known push services. A subscription answered 404 or 410
  is deleted.
- Keys: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` in `apps/worker/.dev.vars`
  (gitignored), written by a script.
- Web: alert switch on a saved line; the service worker shows the message and reads line names
  the app left in Cache Storage.

## Steps (branch `phase-4`)
| # | Work | Who |
|---|---|---|
| 0 | This doc, shared types, return rule | main |
| 1 | Worker | Opus 5.5 medium (encryption, abuse risks) |
| 2 | Countdown timers | Sonnet 5.5 medium |
| 3 | Alert switch and service worker | Sonnet 5.5 medium |
| 4 | Review | Opus 5.5 medium |
| 5 | Phone test over a temporary filtered tunnel | user |

## Not in Phase 4
Deploy, scheduled-return alerts, Telegram. The Telegram data source waits for the user to name
the bot.
