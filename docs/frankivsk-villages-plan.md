# Івано-Франківськ: exact addresses for the villages

User, 2026-12-22: «no guessing, exact data, if it's on the web - build it». So no colouring of a whole village
by its commonest підчерга.

## Problem
The company's lists name about 8,000 houses in the villages, but OSM has house numbers on few buildings there, so
1-7% of outlines are coloured. Підлужжя (68 list rows, 679 houses) was left out of the import: OSM has no
boundary for it.

## Sources checked 2026-12-22
- **City address register + cadastre plots: tried and REJECTED.** The register (data.gov.ua
  `c38eb2a8-dd9e-4e8c-87b4-4293270697c7`, CC BY) gives address and plot number for 390 addresses in force; kadastrova-karta.com's
  public map tiles give plot outlines (as of 24.02.2022, `robots.txt` allows it). 226 have an outline, 119 of those are in the
  company's list, but 72 of the 119 lie over 30 m from the street they name (or it has no road in OSM). Of 13 addresses OSM also has, 9 fall
  in the plot, 2 miss by 1-2 m, 2 by 79 and 266 m. Only 6 new buildings pass every check. Not exact, so no code was kept.
- **Not usable:** Visicom (full house numbers, but as reported from its public contract, clause 5.7, only short caching is
  allowed), dokladno.com (seems to be OSM), kadastr.live, e-construction.gov.ua, mbk.if.gov.ua (did not answer from this
  computer). No city geoportal with addresses was found.
- **Left for exact data:** adding house numbers to OSM on the spot, a licensed address file, or asking the city.

## Built 2026-12-22 (LIVE: both database files loaded 2026-12-22 about 10:27, do not load again; public since `fd6e2460`; committed in `01339eb`)
- **Підлужжя added:** 57 streets, 679 houses, all searchable. OSM has no boundary for it, so only buildings listed in `PLACED`
  (`ivano_frankivsk/config.py`) are its own: 8, of them 6 coloured.
- **13 addressed buildings outside every OSM boundary got their village** from the first ten digits of their plot number,
  equal to the village's code in OSM: 8 Підлужжя (2625884201), 3 Загвіздя (2625881101), 2 Угринів (2625886801).
- **Result:** 9 more coloured buildings (5,895 -> 5,904), 6,563 addressed, 10.0% grey. No other building changed. One place got its
  підчерга. Zones 2,188 -> 2,194 features. The buildings with no house number in OSM stay uncoloured.
- **To go live (needs the user's yes):** 1) in `apps/worker`, once: `npx wrangler d1 execute svitlomap --remote
  --file=../../data/seed/ivano-frankivsk_villages.sql` (about 2,300 writes; checked that the live file plus this one equals the
  full rebuild); 2) `npx wrangler d1 execute svitlomap --remote --file=../../data/seed/ivano-frankivsk_places.sql`;
  3) build and deploy the web app. Mind the 100,000 writes a day with Хмельницький part 2.
- **Checked:** 916 JS and 262 Python tests, type check. **Not checked:** the web build and the app's screens with this data.
