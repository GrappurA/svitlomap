# Performance plan (drafted 2026-12-15, approved the same day)

Measured on the live site (version `afcd17e7`) and on a desktop PC. No phone was measured.

## Findings
- **Outage data does not pile up in the app.** `/api/schedule` sends only today and tomorrow
  (850 bytes). `/api/reports` sends power reports of the last hour and socket reports of the last
  3 hours; the cron deletes reports after 24 hours. `schedules` gains one small row a day, read by
  its key. Added places are the only thing kept for good: the feed sends the newest 1000, so
  older ones would drop off the map past that.
- **Live bug: phones may keep old answers for up to 4 hours.** An answer from the edge cache says
  `max-age=14400` less its age, instead of 60 s (schedule) or 30 s (reports). `cachedAnswer` in
  `http/edge-cache.ts` reads max-age back from the kept copy, where Cloudflare has put 4 hours
  (most likely the zone's Browser Cache TTL). Answers made fresh by the Worker are right.
  Seen in a browser on the live site at 13:07: a 47-minute-old copy with LOE's 11:50 schedule,
  while the server had the 12:28 one; areas with power were drawn red.
- **First visit is about 4 MB** compressed, plus the basemap: buildings 2.3 MB, zones 0.9 MB,
  JavaScript 0.4 MB. Saved for offline, so downloaded again only when a file changes.
- 42,442 of 64,870 buildings have no subqueue (always grey unless 5 people report them). Without
  them the buildings file is about 0.8 MB instead of 2.1 MB (same compression for both).
- **Map work repeats on every render.** `placeFeatures` in `MapView.tsx` recomputes all 1,895
  places even when a panel opens. It also scans every report for every place:

| Power reports / sockets / added places | Feed, compressed | Places, desktop ms | Rings, desktop ms |
|---|---|---|---|
| 1 / 0 / 0 (today) | 0.1 KB | 17 | 0.1 |
| 50 / 20 / 10 | 2.5 KB | 27 | 1 |
| 200 / 50 / 50 | 9 KB | 43 | 4 |
| 500 / 200 / 100 | 22 KB | 117 | 12 |
| 2000 / 1000 / 1000 (the caps) | 123 KB | 776 | 130 |

## Steps
1. **Cache bug, first and on its own.** Keep the intended max-age in our own header, as
   `x-stored-at` already does, and use it in `cachedAnswer`. The app also fetches schedule and
   reports with `cache: "no-cache"`, which gets past copies phones already hold. Test with a
   cache that rewrites `cache-control`. After deploy, check that a HIT says at most 60 / 30.
2. **Map work.** Memoise places and rings on places, feed, schedule and `now`; group reports by
   subqueue and sockets by place once per feed; read the Kyiv time once per pass. Rules stay the
   same: existing tests must pass. Rerun the table above.
3. **Smaller updates.** Put MapLibre in its own file, so an app update does not download it again.
4. **Buildings file.** User's choice: grey buildings stay. Two files: the coloured ones load
   first (about 0.8 MB), the ones with no subqueue right after. Nothing is lost: grey houses can
   still be tapped and reported, and an import that gives one a subqueue moves it to the first file.

Later, only if reports pass about 200 an hour: answer 304 when the feed has not changed.

Done here, no subagents: each step is one or two modules. Deploy only after a separate go-ahead.

## Result (built 2026-12-15, not committed, not deployed)
- Cache: own header `x-kept-max-age`; the app fetches both with `no-cache`.
- Map work at the caps: places 776 -> 68 ms, rings 130 -> 62 ms; today's load 17 -> 5 ms (desktop).
  New `packages/shared/src/report-index.ts` groups reports once per list: never change a report
  list after passing it to the rules.
- JavaScript: own code 93 KB and MapLibre 271 KB in separate files (was 360 KB in one).
- Buildings, compressed: 797 KB first, then 1280 KB (was 2063 KB in one). The second file is not
  in the precache but in its own cache (`pwa/data-cache.ts`), so the first visit does not wait.
- Checked: 624 tests, type check and build in a clean worktree; Browser pane at 375 px with the
  real data: colours, stripes, taps and reports on both kinds of building, second file cached.
- Not checked: a phone, offline start, a slow first visit, and the cache fix on the live site
  (only Cloudflare rewrites the header). After deploy a HIT must say at most 60 / 30.
