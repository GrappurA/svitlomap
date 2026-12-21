# Івано-Франківськ, then Хмельницький (night of 2026-12-22)

User, 2026-12-22: build Івано-Франківськ alone overnight, same rules and same UI/UX as Lviv and Вінниця, at
least 75% coverage, each feature in its own session, then another big city with easy data.

## Decided (user, 2026-12-22)
- **Going live: hidden only.** Migrations, both cities' seeds and deploys to the live site are approved, with
  `live: false`. Showing a city to users waits for the user. No push to GitHub.
- **Coverage:** at least 75% of buildings that have an address get a підчерга (the measure used for Lviv and
  Вінниця). No guessing from neighbours or the nearest street to reach it.
- **Second city:** Хмельницький.
- **Credit in «Про застосунок»:** minimal, the same as Вінниця's live text («Графіки: Світлобот.» plus the power
  company). The user was told that Svitlobot's CC BY 4.0 asks for a link and licence, and chose this.
- Any website may be used. Bot checks and `robots.txt` bans are still not worked around.
- Plans are written here and built without waiting for approval.

## Sources (checked 2026-12-22)
| | Івано-Франківськ | Хмельницький |
|---|---|---|
| City id / Svitlobot folder | `ivano-frankivsk` / `ivano_frankivsk` | `khmelnytskyi` / `khmelnytskyi` |
| Hours | live, 22 Dec has outages | live, 22 Dec has outages |
| Address list | 12 PDFs, one per підчерга, winter 2026-27, linked under «Графіки погодинних вимкнень» on <https://oe.if.ua/uk/sections/5e9f1c5fdb9c42704449b999> (needs `curl --compressed`) | one PDF, 78 pages, households, 2026-10-09, `hoe.com.ua/Content/Uploads/GPV6/pdf/` |
| Columns | черга, підчерга, район, населений пункт, вулиця, будинки | населений пункт, вулиця, будинки, підчерга |
| Rough box | 48.87-48.97 N, 24.64-24.79 E | 49.36-49.48 N, 26.87-27.10 E |
| OSM outlines in the box | 32,755, of them 6,440 with an address (20%) | 28,440, of them 16,657 with an address (59%) |

Known traps: in the Івано-Франківськ PDFs a long settlement name overprints the street column, so text must be read
by column, not by line. «Івано-Франківський» is also a district, so rows are picked by settlement. A non-household
list exists for Хмельницький but seems to give only whole черги: not to be mixed in without a check.

## Sessions, in order
1. **Hours for several cities** (Worker, shared, web texts): the Вінниця job becomes one job per Svitlobot city;
   Івано-Франківськ added hidden with its own cron; migration `0007` (drop `houses_position`).
2. **Івано-Франківськ addresses** (Python import, data): runs beside 1, no shared files.
3. **Івано-Франківськ places and zones** (after 2).
4. **Івано-Франківськ in the app** and the parity check against Lviv (after 1 and 3).
5. **Хмельницький addresses**, then 6. **places, zones, app, parity check**.

The main session checks each result, applies migrations, loads seeds and deploys. A city below 75% is
still built hidden, with the shortfall written here.

Rules for every session: work on `ux-fixes` in the main folder (imports need the gitignored `data/`), touch only
your files, commit only your paths, never deploy, never write to the remote database, never push.

## Results
(filled in as sessions finish)
