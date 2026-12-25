# Lviv: the 1,036 missing house positions

**Status: LOADED into the live database 2026-12-22 23:32 on the user's yes: do not load it again.** Result at the end.

Live Lviv lacks the map position of 1,036 houses (322 streets) and search words of 11 streets that `data/seed/addresses.sql` has:
an older local import was never loaded. Users notice it when they search such a house: the app gets its hours but no point on the map.
Reports for those buildings may also be refused, since the Worker looks for a listed house nearby.

## Rules
- The start is what the live database holds, read on 2026-12-22 (read only), not a local seed.
- Only empty positions are filled and only search words are added. Any other difference stops the script.
- No підчерга, house or street is added, removed or changed. No deploy is needed.

## Steps
1. Save the live rows to `data/lviv-live-2026-12-22/`.
2. `scripts/import/addresses/export_live_gaps.py` writes `data/seed/lviv-positions/lviv_update.sql` and its rollback.
3. Try update, rollback, update on a scratch D1.
4. Ask for the load.

## Result, 2026-12-22 (steps 1-3)
| Check | Result |
|---|---|
| Difference live -> seed | exactly 1,036 empty positions and 11 streets' search words; nothing else |
| Each position against `data/out/buildings.geojson` | all 1,036 belong to a building with the same підчерга: 1,023 lie inside one, 13 are within 0.5 m of the centre of one |
| Update, rollback, update on a scratch D1 seeded with the live rows | returns to the same rows each time; Вінниця's rows, loaded beside them, unchanged |
| Lviv houses with a position | 22,460 -> 23,496 of 27,816 (4,320 stay without one) |
| Python tests | 305 pass |

About 6,238 writes. SHA-256 of `lviv_update.sql` starts with `2f0d4ae5`.
Not checked: the app's screens with the new rows.

## Load (done), in `apps/worker`
Not around 02:20 Kyiv on 2026-12-23 (the Хмельницький load). If Lviv's live rows changed since 2026-12-22 22:20, read them again and
remake the file first: it writes whole rows.

1. Note the restore point: `npx wrangler d1 time-travel info svitlomap`
2. Load once: `npx wrangler d1 execute svitlomap --remote --file=../../data/seed/lviv-positions/lviv_update.sql`
3. Expect 23,496: `npx wrangler d1 execute svitlomap --remote --command="SELECT COUNT(lat) FROM houses WHERE city='lviv'"`

Rollback: the same command with `lviv_update_rollback.sql`.

## Loaded, 2026-12-22 23:32
- Just before: live rows still equal to the saved ones. 4,166 rows written.
- After: all 27,816 houses and 1,316 streets of live Lviv equal `data/seed/addresses.sql`; 23,496 have a position. Counts and
  positions of the other four cities unchanged. Топольний пров. 1-й, 1 and 2 now answer with a point on the live site.
- Database before the load: bookmark `000007b7-00000006-00005149-d3fa0e9e5d512d09d8a0fda611f60ec2` (restoring it also undoes everything written since).
- **The 11 streets' search words change nothing users see:** search reads the web app's `streets.json`, which already had them.
- Not checked: the app's screens, a real phone.
