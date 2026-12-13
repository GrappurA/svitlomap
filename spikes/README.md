# Phase 0 probes (throwaway)

Results are in [../docs/data-sources.md](../docs/data-sources.md).

| Folder | Checks |
|---|---|
| `address-match` | OSM addresses against LOE subqueues. **Do not rerun**: LOE answers bulk requests with a bot check |
| `places-compare` | Places Overture adds over OSM |
| `building-size` | Size of the building map layer |
| `worker-probe` | LOE access and web push from a Cloudflare Worker |

## Running the Worker probe
In `spikes/worker-probe`:

1. `npm install`
2. `npm run keys` (writes `.dev.vars`, gitignored)
3. `npx wrangler login`
4. `npx wrangler deploy`
5. `npx wrangler secret bulk .dev.vars`
6. Open the printed URL: check `/loe`, then press the test push button.
7. Read CPU time in the Cloudflare dashboard, then `npx wrangler delete`.
