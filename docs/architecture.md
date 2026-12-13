# Architecture

Stack: React, TypeScript, Vite, MapLibre; Cloudflare Workers (which also serve the web app) and D1; web push; Telegram bot.

## Planned layout
- `apps/web`: PWA, features `map`, `places`, `reports`, `alerts`
- `apps/worker`: `schedule`, `reports`, `push`, `telegram`
- `packages/shared`: status rules and types
- `scripts/import`: address and place imports
- `spikes/`: throwaway Phase 0 probes, not part of the app

## Phases
| Phase | Scope | Done when |
|---|---|---|
| 0 | Risk tests | We know it works, or what to change |
| 1 | Street and building import, schedule updates, places | A Lviv address returns subqueue and today's schedule |
| 2 | Map, nearest powered, search, saved lines, offline | A charging spot can be found on a phone |
| 3 | Reports, majority rule, spam limits, add place | Tests show reports override the schedule correctly |
| 4 | Timers, web push, Telegram bot | A confirmed return reaches a phone |
| 5 | Deploy, field test | Friends use it during a real outage |

Each phase needs the user's approval before it starts.
