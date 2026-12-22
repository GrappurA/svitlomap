# Полтава: fill the grey addresses from the company's address form

**LIVE BUT HIDDEN since 2026-12-22 14:36 (Worker `65410320`), update loaded: do not load it again.**

Approved by the user on 2026-12-22 («build Poltava in separate sess»). Nothing is committed, pushed, loaded
into the live database or deployed without a new yes.

## Source
The address form of Полтаваобленерго on `poe.pl.ua` (`/customs/search-disconnection-cabinet.php` for streets and
houses, `disconnectinforesult-cabinet.php` for one address). No login, no bot check, `robots.txt` does not bar
`/customs/` (rechecked 2026-12-22).

Seen on the first requests: the answer for an address does **not** repeat the street or house, and an address with
several connections gets no підчерга at all. So the names kept with each answer are the ones the form's own street
and house lists print, which are also what was asked.

## Rules
- One request at a time, at least 1.5 s apart, raw answers cached in `data/poltava/lookup/`, so a stopped run resumes.
- A 403, 429, captcha, bot check or other unexpected page stops the run. No workaround.
- Accept only when all of these hold:
  - same street: the same type and the same name words as the OSM street (any of its spellings, or its OSM
    `old_name`), and only one street of the form has that name;
  - same house: the same house key (no fallback from «18 к1» to «18»);
  - every form entry of that house that answers gives the same single підчерга, and none says «several connections».
- An answer colours only that house. No neighbour, majority or whole-street conclusions.
- Buildings the PDF already colours are not asked about and never changed. Where the PDF says something about the
  street (whole street with exceptions, or a doubtful one) and the form says otherwise, it is reported.

## Steps
1. `poltava/grey.py`: the grey addressed buildings, deduplicated by address (pure).
2. `poltava/form.py` (requests, cache, stop on a block) and `poltava/lookup_grey.py` (runner). About 30 first.
3. `poltava/answers.py`: cached answers -> accepted and rejected, with the reason (pure), with tests.
4. `poltava/overlay.py`: add the accepted houses after the PDF's colouring, in buildings and search (Полтава only;
   no change in `citylist/`), with tests.
5. Rebuild addresses, places and zones; `poltava_update.sql` (changes only) and its rollback, with a write count.
6. Verify: Python and JS tests, type check, web build, 50 random new houses against the raw answers, other cities'
   `data/out` and `data/seed` unchanged.

## Result (2026-12-22, built locally; not committed, not loaded, not deployed)
| Addressed buildings (6,659) | Before | After |
|---|---|---|
| Grey, all | 2,642 (39.7%) | 1,752 (26.3%) |
| Grey, Полтава city (5,153) | | 1,415 (27.5%) |
| Grey, Розсошенці (997) | | 268 (26.9%) |

**The 25% goal is not met** (short by about 90 buildings).

| 2,516 grey addresses (2,621 buildings) | Count |
|---|---|
| Accepted | 869 (890 buildings) |
| Rejected: empty answer, the house is not in the outage schedule | 547 |
| Rejected: several connections at the address | 446 |
| Not found: house not in the form's list | 352 |
| Not found: street not in the form | 302 |

- About 2,200 requests, one at a time, 1.6 s apart. No 403, 429 or bot check.
- **Street names:** 842 accepted addresses match the same name, 27 an initial («П.Мирного» = Панаса Мирного,
  «О.Ольжича» = Олега Ольжича; Розсошенці). A bare surname («Гребінки») or a typo is refused. To drop the
  initial ones, remove `_by_initials` in `poltava/form_match.py`.
- **Against the PDF:** no coloured building changed or lost its підчерга. 25 answers differ from the PDF's whole-street
  підчерга: 23 on streets where the PDF also lists houses elsewhere, 2 on doubtful ones; such streets were never
  coloured as a whole, so nothing is overridden. Listed in `data/poltava/lookup/report.json` (`differs_from_list`).
- Search gains 95 streets and 869 house rows. «Харківське шосе» now stands beside the PDF's unmatched «шосе Х.».
- «Про застосунок» no longer says that part of Полтава is grey (removed on the user's request).
- **Checked:** 930 JS tests, 270 Python tests, type check, web build; 50 random new buildings against the raw answers
  and OSM house numbers, 0 mismatches; every other city's `data/out` and `data/seed` file byte-identical;
  `poltava_places.sql` unchanged; update and rollback run on the local database; search for «Андрія Ярешка, 10»
  shows підчерга 3.1 locally. **Not checked:** the live site, a phone, the answers against the real outages.

## Files to load
- `data/seed/poltava_update.sql`: 95 streets and 869 house rows added, nothing removed. About **2,700 writes**
  (free limit 100,000 a day, resetting at 02:00 Kyiv; fits beside Хмельницький's 52,100).
- `data/seed/poltava_update_rollback.sql`: takes them out again, about 2,700 writes.
- `data/seed/poltava_addresses.sql` is now the full new seed. The previous one, which the live database holds
  (612 streets, 8,405 house rows, checked 2026-12-22), is `data/poltava/before_addresses.sql`.

## To go live (needs the user's yes)
**A deploy takes everything in this folder**, not only Полтава: all cities' `data/out/` and the uncommitted Worker
code of the Івано-Франківськ hours comparison (needs migration `0008` first). Settle those with their plans before
deploying: [frankivsk-official-hours-plan.md](frankivsk-official-hours-plan.md),
[frankivsk-villages-plan.md](frankivsk-villages-plan.md), [khmelnytskyi-more-data-plan.md](khmelnytskyi-more-data-plan.md).
Do not load while the 02:20 Kyiv task on 2026-12-23 is running. In `apps/worker`:

1. Note the restore point and check the rows (612 streets, 8,405 house rows expected):

       npx wrangler d1 time-travel info svitlomap
       npx wrangler d1 execute svitlomap --remote --command="SELECT (SELECT COUNT(*) FROM streets WHERE city='poltava') s, (SELECT COUNT(*) FROM houses WHERE city='poltava') h"

2. Load once, then repeat the count (707 and 9,274 expected):

       npx wrangler d1 execute svitlomap --remote --file=../../data/seed/poltava_update.sql

3. Deploy (the map's colours are static files), from the project root and then `apps/worker`:

       npm run build -w @svitlomap/web
       npx wrangler deploy

**Rollback:** `npx wrangler rollback 3c3247b0-8979-4bb6-940d-127f5a23a6d0` (the version the handoff names as live;
check with `npx wrangler deployments list` before deploying), then, if the rows must go too:

    npx wrangler d1 execute svitlomap --remote --file=../../data/seed/poltava_update_rollback.sql

## Running it again
From the project root: `poltava/lookup_grey.py` (network, about 2 hours on an empty cache; cached answers are never
asked again, so delete `data/poltava/lookup/raw/` to refresh them), then `poltava/run.py`, places, zones, and
`poltava/export_update.py`. Before `run.py`, copy the loaded seed to `data/poltava/before_addresses.sql`.
