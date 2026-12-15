# Phase 1 plan (approved and done, 2026-12-13)

**Done when:** on this PC, asking the Worker for a Lviv address returns its subqueue and today's
schedule, and asking for places returns the merged list. No UI and no deploy in this phase.

## Step 0: foundation (main session)
- First commit of what exists now.
- npm workspaces, TypeScript, Vitest; `apps/worker`, `packages/shared`, `scripts/import`.
- The contracts the others build against: D1 schema, API types, and address-key test cases
  shared by Python and TypeScript.

## Steps 1 to 3: subagents, in parallel
| # | Work | Folder | Model (medium) | Why |
|---|---|---|---|---|
| 1 | Address import: PDF rows, OSM match, D1 seed, building GeoJSON with subqueue | `scripts/import/addresses` | Opus 5.5 | Matching is the hard part |
| 2 | Places import: OSM plus Overture at 0.5+, junk filter, D1 seed | `scripts/import/places` | Sonnet 5.5 | Spike code already works |
| 3 | Worker: schedule fetch and parse on a timer, address search, address and places endpoints | `apps/worker`, `packages/shared` | Sonnet 5.5 | Well scoped once contracts exist |

Import scripts are Python (they reuse the spikes, `pdfplumber` and `duckdb`); the Worker is
TypeScript.

## Step 4: review and check (main session, plus one Opus 5.5 reviewer)
- Load the seeds into a local D1 and run the Worker locally.
- Check sampled addresses against `data/loe-saved`.
- Report coverage and compare it with the spike: 69.8% of addressed buildings.

## Rules the code must follow
- A schedule that fails to load or parse shows as **unknown**, never as "power on".
- Show the time of the last successful schedule fetch.
- Street type is part of the address key, so a street and an avenue with one name stay separate.
- An address in more than one subqueue returns all of them.
- Never call LOE's live address lookup.
- Files stay under about 300 lines.

## Not in Phase 1
Map, reports, alerts, Telegram, deploy.

## Open risk
LOE's permission for reuse is unknown. It does not block local work; asking LOE was dropped 2026-12-15.
