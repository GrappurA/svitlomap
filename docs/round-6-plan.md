# Round 6: more houses, road strips, read limits (approved 2026-12-14)

Three independent parts. Each can be approved, changed or dropped on its own.

## A. More houses from the city address register

### Findings
- The Lviv open data portal has «Адресний реєстр» (`/dataset/adreslviv`), run by the city's
  state registration office: one row per assigned address, with street code, street type and
  name, house number, block (`pavilion`), district and a WGS-84 point (`x` lon, `y` lat).
  Licence: Creative Commons Attribution. Updated weekly; last update 2026-12-14.
- The portal warns that field names will change. The import must check the columns and stop
  with a clear message if they differ.
- Scripts get a Cloudflare bot check on the portal (403, `Cf-Mitigated: challenge`); the
  browser opens it normally. The CSV is downloaded in a browser, never by script.
- Today 21.5% of addressed OSM buildings match no LOE house, and about half of all outlines
  (OSM buildings with no address) get no colour at all.

### Steps
1. Download `register.csv` in the browser to `data/register.csv` (gitignored). Needs your OK:
   file size unknown until then.
2. Spike (`spikes/register/`, thrown away after): count Lviv rows, how many points fall inside
   an OSM outline that has no address, and how many register addresses match an LOE house.
   Report the numbers before building anything.
3. If the spike shows a real gain: `scripts/import/addresses/register.py` (read and check the
   CSV) and `register_match.py` (point in outline). An outline with no OSM address takes the
   register address whose point lies inside it; several different addresses inside one outline
   are kept as a list, matched to LOE like OSM's. OSM's own address wins when both exist.
   The register's street names also help match OSM streets LOE writes differently.
4. Rerun the address and zone imports; compare coloured outlines before and after.
5. Credit «Адресний реєстр Львівської міської ради, CC BY» in the About panel and credits.
6. Python tests for both new modules; existing 78 Python tests must still pass.

### Step 2 result (spike, 2026-12-14, `spikes/register/spike.py`)
- Register: 29,973 Lviv addresses, all with a point. 21,858 (73%) match an LOE house; the rest
  are streets or numbers LOE's list does not have.
- OSM outlines in Lviv: 44,837; 26,437 with an OSM address; 20,744 coloured today.
- Points inside an outline: 17,993. They colour 512 outlines that have no OSM address and 376
  whose OSM address LOE did not match: 20,744 -> 21,632 (+4.3%).
- Points outside every outline, joined to the nearest uncoloured outline with no address:
  +254 within 5 m, +321 within 10 m, +346 within 20 m.
- Total gain: about 1,200 outlines (+6%). The 18,400 outlines with no address are mostly small
  (median 98 m2, 6,533 under 60 m2): sheds, garages and outbuildings no register lists. They
  already sit inside the coloured ground the zones draw within 30 m of each house.
- So the register is a small gain, not the missing half. The limit is LOE's own list.

### Built (user said "Yes, build it", 2026-12-14)
- `addresses/register.py` (read and check the CSV) and `addresses/register_match.py` (points
  on outlines; inside, else the nearest unaddressed outline within 10 m: the 10 m step was in
  the +6% figure the user approved). «Корпус» is ignored. OSM's own match wins; for house
  map points, OSM-tagged buildings win too.
- Result: +1,684 coloured outlines (the spike's lower figure had glued «корпус» onto numbers).
  Credit in About and the building layer. Spike deleted.

### Neighbour estimate (option, not in the steps)
Buildings still without a subqueue could take the one shared by their addressed neighbours,
shown as «орієнтовно». Decide after step 4, when we know how many are left.

## B. Long coloured strips along roads

### Cause (measured on today's data)
`zones/absorb.py` gives an empty block its neighbour's colour when it is small (under 1 ha) or
thin (mean width under 20 m). The thin rule also catches long slivers between parallel roads,
tracks and carriageways: 29 such blocks over 1 ha are filled, the longest 3.3 km long and 4 m
wide; 168 of the small ones are also over 500 m long. Filled in a chain, they run out of the
city as coloured strips.

### Fix
1. A filler must also be short: its longest side (oriented bounding box) at most 250 m. Longer
   slivers stay blank like parks. Traffic islands and short medians still fill.
2. Test cases in `test_absorb.py`: short island fills, 1 km sliver stays blank.
3. Rerun the zone import; report counts and the file size; look at city zoom in the Browser
   pane at 375 px for strips and for new holes between blocks in the centre.

If holes appear in the centre, the fallback is to colour only the part of a sliver within 30 m
of coloured ground. More work; only if the simple rule fails.

## C. Read limits before the beta

### Today
- Writes are limited per device and per IP (reports, places, alerts, feedback) through
  `rate_hits` in D1.
- Reads have no limit. GET answers say `cache-control: public, max-age=...`, but a Worker's
  own answers are not kept in Cloudflare's edge cache unless the code puts them there, so every
  GET reaches D1. D1 free plan: 5 million rows read a day.

### Steps
1. Measure: rows read per GET route with D1's `meta.rows_read`, on the local D1 with the real
   seeds. Gives the daily budget per user.
2. Per-IP limit on all `/api/*` with Cloudflare's Workers rate limiting binding
   (`[[ratelimits]]` in `wrangler.toml`, no D1 cost): e.g. 120 requests a minute per IP, answer
   429 with `retry-after`. The app shows «Забагато запитів, спробуйте за хвилину». Exact number
   after step 1. Limit is per Cloudflare location, so approximate; fine for the beta.
3. Edge cache for public GETs (houses, address, schedule, reports) with the Cache API, using
   the same max-age as today. Changed after the review: the key holds only the route's own
   parameters, request headers never skip the cache, an accepted report or place forgets the
   cached feed, and a cached answer tells the browser only the max-age it has left.
4. Vitest for the limit and the cache keys; check live that a burst gets 429.

### Step 1 result (2026-12-14, query plans on the local D1; local D1 does not report rows read)
| Route | Used by the app | Rows read per call |
|---|---|---|
| `GET /api/reports` | every 60 s while open | reports of the last hours + all user places |
| `GET /api/schedule` | on start | 1 |
| `GET /api/address` | per address search | about 4 |
| `GET /api/houses` | per street picked | up to 405, usually tens |
| `GET /api/streets` | no (search uses `streets.json`) | 1,257, whole table every call |
| `GET /api/places` | no (map uses `places.json`) | up to 1,895 |

- 7 testers use far under 5 million rows a day; the risk is one script. At 120 a minute one IP
  could read 217 million rows a day through `/api/streets` alone, and D1 then refuses every
  query until the next day: the app goes down for everyone.
- Rate limiting binding: periods of 10 or 60 seconds only, counted per Cloudflare location,
  approximate. `limit({key, delta})` can charge an expensive route more than 1.
- Cache API: answers are kept only in the data centre that made them. The docs do not say it
  works on `workers.dev`; to be checked live with a test header after deploy.

Decision (user, 2026-12-14): remove `GET /api/streets` and `GET /api/places`; `POST /api/places`
stays.

## Order and who does it
B first (small, fixes what testers would see), then C (before inviting testers), then A (needs
your download). All three are done in this session, no subagents: each is one or two modules.
One Opus 5.5 (medium) review at the end of C, since it changes every API answer.

## Answers (user, 2026-12-14: "Approve all")
1. A: download `register.csv` in the Browser pane: yes.
2. B: long slivers stay blank.
3. C: 120 requests a minute per IP to start, adjusted after measuring.
