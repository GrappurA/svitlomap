# Вінниця: add the rest of the user's VOE answers

**Status: rounds 1-5 LIVE since 2026-12-25 (version `b7143696`), 72.1% coloured. Import code committed on `ux-fixes`, not pushed.** Rollback and warnings: top of [session-handoff.md](session-handoff.md).

Goal: colour the grey Вінниця buildings that the user's lookup script already has a підчерга for, exact answers only.
Continues [vinnytsia-voe-answers-plan.md](vinnytsia-voe-answers-plan.md) (956 answers, live).

| Addressed buildings: 20,654 | Grey |
|---|---|
| Now | 11,164 (54.1%) |
| If every new answer were good | 6,338 (30.7%), 4,826 buildings fewer |
| Expected | in between; known only after step 1 |

## What was checked, 2026-12-22 (read only, `voe_results.csv` about 19:00, the script was still running)
- 4,857 addresses with a підчерга that are not live yet, on 318 streets. All in Вінниця; none in Стрижавка.
- 54 rows have two підчерги, written `2.1,6.2`. Our reader expects `;` and would refuse them.
- 6 live houses with two підчерги still have only the first one in the new file. The live ones are right.
- The PDF lists none of the answered houses, so it cannot confirm any answer.

## The problem: some answers are for another address
The script takes the closest street and house when it finds no exact one, and does not save which it took.

| Wrong pick | Does the log show it? | Size |
|---|---|---|
| Street with no word in common | yes, «weak street match» | 40 answers on 11 streets |
| Shorter house number (9-А -> 9) | yes, «weak house match» | up to 145 answers |
| «2-й провулок …» -> «1-й провулок …», or «провулок» -> «вулиця» of the same name | **no** | at most 2,750 answers on 172 streets have such a twin |
| Longer house number (1 -> 10, 12 -> 12-А) when VOE lacks the exact one | **no** | unknown, any street |

The 2,750 is a ceiling: a wrong pick needs VOE to lack the right street. **The live 956 have the same doubt**
(632 are on a street with a twin), so they are checked too.

## Step 1. Names check (the user, outside this project)
Get VOE's own street and house name for each address that has a підчерга: about 5,800, the live ones included.
- The script already has both names (`street_label`, `house_label` in `lookup_and_search`); they only need saving, as two
  new columns, `voe_street` and `voe_house`.
- Only the two name lookups are needed, not the schedule. Streets are remembered, so it is about one request per house.
- Result: a CSV with `city,street,house,voe_street,voe_house`.
- **This lookup is behind a Cloudflare bot check.** Our rule stays: this project's code sends it nothing, and I do not run the
  script. Running it is the user's decision; the clean way is VOE's permission or its full list.

**Without step 1** nothing here can be called exact, and I advise not importing. A hand check of 50 answers would show how
common the error is, but not which answers are wrong.

## Now in `data/vinnytsia-more/`: both batches, built 2026-12-23 after the user's names check ended (20:43)
**3,489 new houses on 127 new streets, the same 29 live ones go grey, grey 54.1% -> 37.2%** (7,680 buildings); update about 10,800 writes. Nothing of the first
batch was lost or changed. Traced by the separate script: 3,486, and the other 3 by eye (a Latin «A», two «шосе» names). Refused: 1,302, not checked: 68.
The section below describes the first batch alone; its «left before going live» list still holds.

## First batch, built 2026-12-23 (user: «yes, build the 3,126 addresses locally»)
Built in a separate copy, so tonight's Чернівці release files are unchanged (checked by checksum). Everything is in `data/vinnytsia-more/` (gitignored):
`inputs/` (snapshot of 19:05), `out/` (map files), `seed/` (full seed, update, rollback), `files.sha256`. `data/out/`, `data/seed/` and
`data/vinnytsia/voe-answers.csv` still hold the old Вінниця.

- **Grey 54.1% -> 39.0%** (11,164 -> 8,049 addressed buildings). 3,144 outlines gain a colour, 29 lose theirs, none changes to another підчерга.
- 3,126 new houses on 78 new streets; 39 of them on two підчерги.
- **29 of the 956 live houses go grey:** VOE answered for another house or street (list: `inputs/voe-refused.csv`, `live`). Among them are 5 of the 6
  «neighbouring number» answers kept on 2026-12-21, and Чикаленка 44/1. 5 on Дмитра Михайловського stay, through the one listed pair of names.
- Update: about 9,700 writes by the script's own count; it and the rollback were both tried on a SQLite copy.
- Code: `scripts/import/vinnytsia/names_check.py`, `check_answers.py`, `export_update.py`; `answers.py` also reads `2.1,6.2`.
- Checked: all 3,126 traced to the raw answer and VOE's names by a separate script; 330 Python and 938 JS tests, type check, web build in the copy.
- **Not checked:** the app's screens, a comparison by hand with VOE's site, that the live rows equal `data/seed/vinnytsia_addresses.sql`.

**Left before going live:** 1) after the Чернівці deploy, copy `out/`, `seed/` and `inputs/voe-answers.csv` into place; 2) ~~new «Про застосунок» text~~ the line about grey houses is removed (user, 2026-12-23), it goes live with this batch;
3) see the app at 375 px, the user compares 20 houses with VOE's site; 4) compare live rows with the base; 5) a separate yes, 2026-12-26 or later.
**Still open:** the answers with another street name, by a list of pairs with evidence (`streets-to-check.csv`).
The user's check skips 65 addresses that have a підчерга but the status `emergency_outage`.

## Round 3: the two rounds disagree, and what to ask next (2026-12-24)
**Do not load the 3,489 built houses until the repeat below is back.** Read only from `voeScript/`, names check of 15:15:
- Round 2: 1,337 new exact answers, 422 refused. With them grey would be about 31% (estimate, not built).
- 38 addresses have a підчерга from both rounds, 25 differ (Соняшникова 2: 4.2 -> 6.1). Round 1's were all from the emergency outage, but normal answers
  split the same way by street: Залізнична 4.2 on 21.12, 6.1 on 24.12. VOE's raw reply differs, not our reading. Temporary or for good: unknown,
  no address has normal answers from two days. The live 956 are from round 1 too.

List for the fixed script: `docs/grey-houses/vinnytsia-round3/grey.csv`, 5,075 addresses, made by `scripts/grey_houses/vinnytsia_round3.py`:
60 «repeat» (normal round 1 answers, 14 live), 2,125 wrong street, 996 not found, 1,894 with no outage shown. Column `voe_street`: VOE's own spelling,
where known. Left out: 1,258 addresses whose street VOE has but not the house. The list of streets to name by hand comes after this run, from `suggestions`.
80% coloured needs about 2,200 more buildings after rounds 1 and 2; 90% about 4,300 of the about 5,100 listed here.

### Result of the first 60 (asked 2026-12-25 01:14-01:24, first real run of the fixed script)
All 60 answered, no errors, street and house exact in every row. **VOE shows a підчерга only when that підчерга has a cut on the shown day.** On 25.12 there are
none for 1.1, 1.2, 4.1, 4.2, 6.1 (our own `/api/schedule?city=vinnytsia`, updated 00:10), so houses there come back as `no_outage`. Against round 1:
- 21 the same, all in підчерги with cuts today.
- 2 not: проспект Коцюбинського 13 and вулиця Дениса Бабія 31 were 5.1; 5.1 has cuts today, but VOE shows none for them. Do not load these two.
- 37 cannot be judged: round 1 put them in 1.1, 1.2, 4.2 or 6.1. All the disputed streets are here (Залізнична, Варшавська, Соняшникова ...).
So round 1 is mostly right where it could be tested, the disagreement is **still open**, and the 3,489 built houses still wait.
`no_outage` is never final: it may only mean «no cut that day». The same goes for the 1,894 «no outage shown» in the list.

**Proposed, NOT approved:** `voe_fast.py` asks a `no_outage` address again on a later day (now it counts as done), «repeat» rows first.
The long run does not need this change to start.

### Result of the whole round 3 (finished 2026-12-25 09:38, read only, nothing built)
All 5,075 asked: 961 with a підчерга (all exact address), 2,051 no cut shown, 1 emergency notice, 2,062 not found (1,792 street, 270 house).

| Вінниця, 20,654 addressed buildings (calculated with the import's own code, nothing written) | Coloured |
|---|---|
| Live now | 45.9% |
| Live + rounds 1-3, newest answer wins, the 2 bad ones removed | 74.0% |
| The same without the 1,142 doubtful answers below | 68.5% |
| Ceiling if all 2,051 «no cut shown» houses also got one | 83.8% |

**Round 1 against today, same address, normal answers:** 2.1, 2.2, 3.1, 3.2, 5.2: 17 of 17 the same. **5.1: only 4 of 6** (and 0 of 3 of its emergency answers).
Round 1 against round 2: 18 of 28 differ (all emergency answers in round 1), mostly 4.2 -> 6.1 and 5.1 -> 6.1. So VOE may have moved some houses out of 5.1 and 4.2;
the reason is not known. 1.1, 1.2, 4.1, 4.2 and 6.1 had no cuts today, so they are not tested.
**Doubtful, hold back until asked again: 1,142** = round 1's 5.1 (778) and 4.2 (206), plus 158 emergency answers or answers on 16 streets where rounds 1 and 2 differ.
219 of them are live now (195 with 5.1).

**«No cut shown», what each house can still be**, from the days it was asked: 655 any of 1.1, 1.2, 4.1, 4.2, 6.1; 463 only 1.2 or 4.2; 446 only 4.1;
486 nothing left (probably outside the schedule, not proven); 1 other. Never colour from this, it only says on which day to ask again.

**Built 2026-12-25 (user: «Build first»):** see the next section. **Still open:** 1) round 4 (lists made, see «Round 4 lists»), 5.1 first (it can be tested on any day 5.1 has cuts, 25.12 is one), then 4.2 and the rest of the 1,142, then the
1,565 silent houses, each on a day with cuts in its group; 2) going live, a separate yes.
Streets not found: some only differ in spelling («вулиця Ярослава Мудрого» / «вулиця Я. Мудрого», 58 houses), to confirm by hand from `suggestions`.

### Rounds 1-3, built 2026-12-25 (in `data/vinnytsia-rounds-1-3/`: `inputs/`, `out/`, `seed/`, `files.sha256`)
Built in a separate copy; `data/out/`, `data/seed/` and `data/vinnytsia/voe-answers.csv` still hold the live Вінниця.
- **Coloured 45.9% -> 68.5%** (grey 11,164 -> 6,514 of 20,654). 5,579 answers used: 4,874 new houses, 705 live ones.
- 4,901 outlines gain a colour, 251 lose it, none changes to another підчерга. No outline or geometry changed.
- The 251 go grey because 223 live answers are doubtful and 29 were for another address (`inputs/voe-held.csv`, `voe-refused.csv`).
- Held back: 1,147 (5 more than estimated: a live answer whose round 1 row was doubtful is held too).
- Update: about 15,700 writes; it and its rollback were both tried on an SQLite copy.
- Code: new `scripts/import/vinnytsia/rounds.py` (which round counts, what is held) with tests; `check_answers.py` reads all three rounds.
- Checked: all 5,579 found in VOE's raw replies by a separate script; 49 with a slightly different street name by eye (VOE leaves out an initial or writes
  «вулиця» before «шосе»; OSM has one such вулиця each). 336 Python and 938 JS tests, type check, web build in the copy.
- **Not tested by asking twice:** round 1's 1.1, 1.2, 4.1, 6.1 and nearly all of round 2 (4.1, 6.1 ...).
- **Not checked:** the app's screens, 20 houses by hand on VOE's site, that the live rows equal `data/seed/vinnytsia_addresses.sql`.
«Left before going live» below holds, with this folder in place of `data/vinnytsia-more/`.

**Fault found after the build: hold 16 more (fixed in the build of rounds 1-4).** Варшавська вулиця, round 1's 6.1 (none live): round 2 gave 1.1 for 13 houses there, and one answer with both
kept the street from counting as disputed. Fix in `rounds.py` at the next build, before anything goes live: if a house changed between rounds, hold round 1's
other answers with the same old підчерга on that street. Checked: no other street is affected. Then make `grey-later.csv` again.

### Round 4 lists, made 2026-12-25 (user: «Make the list»)
In `docs/grey-houses/vinnytsia-round4/`, by `scripts/grey_houses/vinnytsia_round4.py <voeScript folder> <groups with cuts today>`:
- `grey.csv`, 858: held answers that can be tested on 2026-12-25 (cuts in 2.1, 2.2, 3.1, 3.2, 5.1, 5.2, 6.2): 779 with 5.1 first, then 79 with 2.1.
  **Good only for that day;** on another day make it again with that day's groups.
- `grey-later.csv`, 1,822: 289 other held answers, 1,521 houses with no cut shown and 12 round 1 answers to confirm. Needs a day with cuts in 4.1, 4.2, 6.1, 1.1 or 1.2;
  `why` says which. The script counts «no cut» as done, so asking on a wrong day wastes the row.
- Left out: 486 houses that no group fits any more (probably outside the schedule).
Reading the result: the same підчерга again frees the held answer; no cut shown for a 5.1 house on a day 5.1 has cuts means it is not 5.1 now, and it moves to the later list.
The user renames `voe_results.csv` to `voe_results_round3.csv` and `grey.csv` to `grey_round3.csv` first.

### Result of round 4 (`grey.csv`, run 2026-12-25 10:09-11:55; read only, NOT built)
All 858 asked, none missing or repeated, every answer for the exact address: **774 with a підчерга, 84 no cut shown.**
- **5.1: 695 of 779 have a підчерга; 692 the same as before, 3 differ** (Героїв Нацгвардії 67: 3.1,5.1 -> 3.1; Павла Корнелюка 4 and 12: 2.2,5.1 -> 5.1). **2.1: 79 of 79 the same.**
- The 84 silent ones lie on 9 streets: Дениса Бабія 19, Захисників Неба 16, Казимира Малевича 16, Героїв Нацгвардії 14, Замостянська 8, Михайла Малишенка 8,
  Брацлавська 1, Олександра Довженка 1, 1-й Український провулок 1. They are not 5.1 today and stay held.
- **Live now and probably wrong: 19 houses on вулиця Дениса Бабія** (18 shown as 5.1, one as 5.1;6.1). The next build makes them grey.
- **Calculated with the import's own code: 72.2% coloured** (rounds 1-4, the 16 on Варшавська removed; grey 5,752 of 20,654), against 68.5% built and 45.9% live.
  180 of the 223 held live answers come back. Ceiling if every house of the later list gets an answer: 81.4%.
- Results file: `D:/Dev/code/voeScript/voe_results.csv` (rounds 1-3 are next to it as `voe_results_round1..3.csv`).

### Rounds 1-4, built 2026-12-25 (user: «Build rounds 1-4 locally»; in `data/vinnytsia-rounds-1-4/`, replaces `vinnytsia-rounds-1-3/`)
Built in a separate copy; the live Вінниця files in `data/out/`, `data/seed/` and `data/vinnytsia/` are unchanged (compared by checksum). Not live, not committed.
- **Coloured 45.9% -> 72.1%** (grey 11,164 -> 5,768 of 20,654). 6,321 answers used: 885 live, 5,436 new. 405 held (43 live), 29 live refused.
- 5,467 outlines gain a colour, 71 lose it (houses on Дениса Бабія, two others, and the 29), none changes to another підчерга. No outline or geometry changed.
- New rule in `rounds.py`: a підчерга that one house of a street lost in a later round is held for the street's other round 1 answers. It takes out the 16 on
  Варшавська (6.1) **and 16 more on вулиця Павла Корнелюка (2.2)**: houses 4 and 12 had 2.2,5.1 on 22.12 and only 5.1 on 25.12, a day 2.2 has cuts. So 72.1%, not 72.2%.
- Update: about 16,850 writes; `export_update.py` tried it and its rollback on an SQLite copy.
- Checked: all 6,321 found in VOE's raw replies by a separate script (49 with a slightly different street name, the same count as before); no used answer is for a house
  that showed no cut on a day its group had cuts. 337 Python and 938 JS tests, type check and web build pass.
- Not checked: the app's screens, 20 houses by hand on VOE's site, that the live rows equal `data/seed/vinnytsia_addresses.sql`.

**Lists made again** (`docs/grey-houses/vinnytsia-round4/`, same script, which now reads rounds 1-4):
- `grey-later.csv`, 1,915 (the old 1,822, the 84 silent ones and 9 of Варшавська; its other 7 were in it already). A row is only useful on a day one of the groups in `why` has cuts;
  rows that can be tested per group: 4.2 1,389; 1.2 1,203; 4.1 1,186; 6.1 808; 1.1 752. If only some of them have cuts, cut the list to those first.
- `grey-now.csv`, 16: Павла Корнелюка, needs a day with cuts in 2.2 (2026-12-25 is one).

### Go-live checks, 2026-12-25 (nothing loaded or deployed)
- **Live rows: pass.** Read from the live database (read only): 387 streets and 10,806 house rows, equal to `data/seed/vinnytsia_addresses.sql`. On a copy of those rows
  `vinnytsia_update.sql` gives exactly the new seed, and the rollback gives the live rows back.
- **App: pass, one label fault.** Code of `claude/places-by-city` (the live version, same app files) with the new data and the update applied, 375x812, local server.
  Checked: map colours, search (new houses, two підчерги, numbered lanes, a house that is grey now, a removed street), popups of a coloured and a grey building, «Де зарядитись».
  Other cities' data files are the same as in the live build. Not checked: a real phone.
- **Label fault, 5 lanes, 16 houses (FIXED the same day):** OSM's «2-й провулок Гніванське Шосе» (1-й to 5-й) is shown as «шосе Гніванське 2-й»; the word «провулок» is lost.
  Fix (user: «Fix the names»): `seed.py`, `types_of`: a lane named after a шосе keeps its own type; now «провулок Гніванське шосе 2-й». Street ids stay.
  Built again into `data/vinnytsia-rounds-1-4/` (new `files.sha256`): only these 5 street rows differ, no colour or підчерга. Checked with the app's own search and
  title code, not in the browser again; the update and rollback tried again on the live rows; 338 Python tests pass.
- **20 houses: waits for the user.** `docs/grey-houses/vinnytsia-go-live-check.csv`, all from round 1, asked only once, in groups with cuts on 2026-12-25 (compare them that day).
  1,774 used answers are in 1.1, 1.2, 4.1, 4.2 or 6.1, which have no cuts that day, so this check does not cover them.

**The user does not check by hand (2026-12-25).** Instead the lookup script asks the 20 houses again, with the 16 of Павла Корнелюка: `docs/grey-houses/vinnytsia-round5/grey.csv`,
36 rows, only for 2026-12-25 (cuts in their groups). It tests whether VOE still gives the same answer; it is not independent of the script.

### Result of round 5 (36 rows, run 2026-12-25 14:24-14:30; read only, NOT in the build)
- **The 20 check houses: 17 the same, 0 different, 3 not testable.** The 3 are the 5.2 ones: the company cancelled the 5.1 and 5.2 cuts of that day at 13:28 (Svitlobot), so VOE shows none.
  5.2 was the same on every repeat before (part of the 17 of 17 in round 3). Round 4 ended at 11:55, before the change, so its 5.1 result holds.
- **Павла Корнелюка, 16 held 2.2 answers: 8 confirmed, 8 no cut shown** (5, 5-А, 7, 9, 11, 16, 18, 28) while 2.2 was shown for others in the same minutes: holding them was right.
  The 8 confirmed can join a build; the other 8 go to `grey-later.csv`. Results file: `D:/Dev/code/voeScript/voe_results.csv`.
- For later runs: cuts can change during the day, so look at the hours again right before a run.

### Rounds 1-5, built and LIVE 2026-12-25 (user: «Add 8, then go live»; `data/vinnytsia-rounds-1-5/`)
- The build of rounds 1-4 plus the 8 confirmed houses of Павла Корнелюка; nothing else changed. 6,329 answers used, 397 held, grey 5,760 of 20,654 (72.1% coloured).
- Before the load the live rows were equal to the base; after it, equal to the new seed (599 streets, 16,216 house rows; 16,734 rows written).
- Deployed from a copy of `claude/unpublished-hours`, the live branch by then; 1,116 JS tests and the type check passed there, and the app files were the same as the live ones.
- Restore point before the load: bookmark `00000f1b-00000004-0000514c-048a3db91540c5b0ee19ab524ae0ce8c`; prefer the rollback SQL, since the bookmark takes back everybody's alerts and reports too.
- To do at the next lists: the 8 silent houses of Корнелюка join `grey-later.csv`; round 5's three silent 5.2 houses do not count, as that day's 5.2 cuts were cancelled.

### Plan: at least 80% coloured (2026-12-25: step 1 approved and prepared; steps 2-4 not started)
80% is 16,524 of 20,654 buildings; the rounds 1-4 build has about 14,887, so **1,637 more** are needed. The 5,767 grey ones, counted from that build:

| Why grey | Buildings |
|---|---|
| In `grey-later.csv` / `grey-now.csv`: silent 1,649, held 283 | 1,932 |
| VOE writes the street differently, same initial («В.Грабовської»), 15 streets | 305 |
| VOE has only the surname or another short form («вулиця Михайловського»), 18 streets; needs evidence | 320 |
| Other «not found», 370 streets: 501 with other suggestions, 1,847 with none | 2,348 |
| No cut shown on any day, probably outside the schedule | about 580 |
| Other (refused, errors, never asked) | about 280 |

1. **Spelling, any day:** a pair list for the 33 streets, each with evidence that VOE has no second such street; ask those 625 again with `voe_street`.
2. **`grey-later.csv`, on a day with cuts in 4.1, 4.2 and 1.2** (these cover every silent row; 6.1 and 1.1 also for the held ones). If all 625 of step 1 pass, 1,012 of 1,932 are enough (52%); if none, 1,637 (85%).
3. **Reserve, old street names:** 168 of the «not found» streets (1,068 buildings) have a former name in OSM (`old_name`); VOE may still use it. Not tried.
4. Build as rounds 1-6, same checks, then a separate yes to go live. Never colour from neighbours or from «no cut shown».

**Result of step 1, 2026-12-25 (nothing built or live):**
- 27 of the 33 pairs hold up, each with its evidence, in `scripts/import/vinnytsia/name_pairs.py`; 6 are refused there with the reason (53 buildings). 572 buildings are left.
- **291 of the 572 need no new question:** VOE answered for them in rounds 1 and 2 and only the spelling stopped them. `check_answers.py` now uses the pairs for every round,
  so **the next build gets them by itself**: 6,607 answers instead of 6,321, about 73.5% (calculated, not built).
- **281 to ask:** `docs/grey-houses/vinnytsia-round6/grey.csv` (285 rows, with 4 houses to test 5.2), by `scripts/grey_houses/vinnytsia_round6.py`. A house shows its підчерга only on a day
  its group has cuts, so keep the «no cut» ones for another day. Before the run: `voe_results.csv` -> `voe_results_round5.csv`, `grey.csv` -> `grey_round5.csv`.
- After that build about 1,346 more are needed for 80%, or 1,338 with the 8 of Корнелюка that round 5 confirmed: from these 281 and the 1,932 of step 2.
- Checked: all streets of the list are found by the lookup script's own matching code, run offline on the VOE names seen so far; 341 Python tests pass. Not checked: VOE itself.

### Result of round 6 (285 rows, run 2026-12-25 15:41-16:14; read only, nothing built)
- Complete, none missing or repeated. **No підчерга at all:** 191 no cut shown (187 of the list, 4 checks of 5.2), 94 «house not found».
- Why: by Svitlobot no group but 3.1, 3.2 and 6.2 still had cuts that day once 2.1 and 2.2 were cancelled at 15:49 (5.1 and 5.2 at 13:28). So the 187 are probably not in 3.1, 3.2 or 6.2; the rest is open.
  5.2 is still not tested again. The 187 have to be asked again; the 94 numbers are not in VOE's list under these streets (Свідзінського 32, Орлика 13), so they stay grey.
- **Way to 80%, from the live 72.1% (14,894):** with the 291 of step 1 15,185 (73.5%); 1,339 more needed; from which houses, see «Lists for round 7».
- (Corrected the same day: 22 and 23.12 had cuts in all 12 groups in the morning, cancelled later. So one early run can cover every group.)

### Lists for round 7, made 2026-12-25 (user: «Make the lists»)
In `docs/grey-houses/vinnytsia-round7/`, by `scripts/grey_houses/vinnytsia_next.py`; they replace `vinnytsia-round4/grey-later.csv`. Take ONE, by the day's groups:
| List | Rows | For a day with cuts still ahead in |
|---|---|---|
| `day-all.csv` | 2,591 | 1.1, 1.2, 4.1, 4.2 and 6.1 (best) |
| `day-41-42.csv` | 2,512 | 4.1 and 4.2 |
| `day-11-12-41-61.csv` | 1,856 | 1.1, 1.2, 4.1 and 6.1, not 4.2 |

- They overlap: after a run make them again (first `schedule_history.py`, then `vinnytsia_next.py`), or the second run asks the same houses twice.
- Order: held answers, then houses with no cut shown, then 529 «maybe outside the schedule» (silent on 22.12, when nearly every group had cuts); the last can be left out if time is short.
- **The old «no group fits» rule was wrong:** it took a group's cuts as standing all day, but they are cancelled during the day. Now a group is ruled out only if it had cuts ahead at the minute of the question
  (`voe_silence.py`). Tested on houses with a known підчерга: right for 2,925 of 2,927 on 24 and 25.12; half wrong on 21.12 and 81 of 2,933 on 22.12, so those days rule nothing out.
  The 486 houses dropped before are therefore back, except the ones not silent any more.
- **For 80%:** 1,339 more buildings are needed after the next build: 52% of the 2,591, or 65% if the 529 give nothing.
- Checked: no row twice, all 187 of round 6 and the 8 of Корнелюка are in, none of the 94 not at VOE, none already coloured.

### Result of round 7 (`day-all.csv`, 2,591 rows, run 2026-12-25 16:33-21:55; read only, nothing built)
- Complete, none missing or repeated, no errors. **23 with a підчерга, all 1.1** and all for the exact address; 2,567 no cut shown; 1 emergency outage without a підчерга (Данила Галицького 58).
- Why so few: by Svitlobot 1.1, 1.2, 4.1, 4.2 and 6.1 had no cuts on 25.12, and the last cuts of the day (3.2, 3.1, 6.2) were cancelled at 17:49, 18:07 and 19:14. So the silence says little.
- The 23 came from VOE's hours for **26.12** (1.1: 16:00-18:00), first seen at 21:13:36. Svitlobot had no 26.12 hours at 22:25. All 23 were in the «maybe outside the schedule» part, so do not drop that part.
- Still to ask: 2,568. The next build would use 6,638 answers (6,615 without this run).
- **Fault in `vinnytsia_next.py`, FIXED the same day:** a held answer that was silent on a day without cuts in its group lost its «held» mark and its place at the top.
  Now it stays held until its own group is ruled out (`held_groups` in `voe_silence.py`, with a test).

### Lists for round 8, made 2026-12-25 (user: «Make the lists»)
In `docs/grey-houses/vinnytsia-round8/`; they replace the round 7 lists. **Ask `check-groups.csv` first** (12 houses with a known підчерга, one per group, about 2 minutes):
a group whose house shows its підчерга has cuts on VOE at that moment. Then ONE long list, started at once, since cuts are cancelled during the day:
| List | Rows (held first) | Start it if the check shows |
|---|---|---|
| `day-all.csv` | 2,568 (305) | 1.1, 1.2, 4.1, 4.2 and 6.1 |
| `day-41-42.csv` | 2,469 (206) | 4.1 and 4.2 |
| `day-11-12-41-61.csv` | 1,814 (100) | 1.1, 1.2, 4.1 and 6.1, not 4.2 |

- If the check shows anything less, do not start a long run; try another day or later in the evening, when VOE may already show the next day.
- Files in `voeScript`: `voe_results.csv` -> `voe_results_round7.csv` and `grey.csv` -> `grey_round7.csv` before the check. To repeat a check, delete that check's small `voe_results.csv` first,
  or the script skips the 12 as done. The long run may add to the check's `voe_results.csv`.
- Weak spot: the 1.2, 4.1, 4.2 and 6.1 check houses gave their підчерга once each (21-24.12), the others were seen on 25.12. One silent house is a strong hint, not a proof.
- Checked: no row twice, `day-all.csv` is exactly the 2,591 minus the 23, no check house is in it; 341 import tests and 5 of the list script pass. Not checked: VOE itself.

### Result of `check-groups.csv` (12 houses, 2026-12-25 23:29-23:31)
- VOE already shows cuts for 26.12 in 1.1 and 1.2 (16-18), 3.1 and 3.2 (18-20), 5.1 (20-22), 6.2 (15-16). Silent: the houses of 2.1, 2.2, 4.1, 4.2, 5.2. So no long list fits.
- **The 6.1 house, 1-й Київський провулок 26, now shows 1.1** (6.1 in round 2, with cuts on 24.12; same exact address). The live map colours it 6.1, so it is probably wrong now.
  The other 6 houses that showed a підчерга gave the same one as before.
- **Doubt:** about 420 answers in the live build are 6.1, nearly all seen once, 378 of them last in round 2. How many moved is not known.
- **List made 2026-12-25 (user: «Make the 6.1 list»):** `docs/grey-houses/vinnytsia-round8/recheck-6.1.csv`, 424 houses on 37 streets, by `scripts/grey_houses/vinnytsia_recheck.py`.
  406 of the 407 live 6.1 rows (all but the house above) and 18 not live yet. One house per street comes first, so the first 37 answers already show which streets moved.
  To be asked before the 26.12 cuts (16:00); it adds to the check's `voe_results.csv`. A house that shows 1.1 has moved; silence proves nothing, as 6.1 itself may have no cuts that day.
- Then: a build with the corrected houses, a separate yes to go live. On streets where some houses moved, `rounds.py` today holds back only round 1 answers, not round 2: decide this at the build.

### Night of 25-26.12: 6.1 has cuts after all, a list for 26.12 (user: «continue overnight»)
- The user's run of `recheck-6.1.csv` started 23:35. **By 23:38 VOE showed 6.1 for 11 of the first 12 houses, one of them as 1.1,6.1** (Варшавська 27). So «no long list fits» above was wrong:
  the one 6.1 check house had moved to 1.1. At 23:29-23:38 VOE showed 26.12 cuts in 1.1, 1.2, 3.1, 3.2, 5.1, 6.1 and 6.2.
- **New list: `docs/grey-houses/vinnytsia-round8/day-26-dec.csv`, 1,819 houses** that can be in one of these groups (105 held first). It replaces `day-11-12-41-61.csv` for this day.
  Left out: 755 that can only be in 4.2 or another group not seen. `check-groups.csv` was made again too: its 6.1 house is now Брацлавська 14.
- The list goes to `voeScript/grey.csv` only after the recheck ends; it shares no house with it, and its answers may be added to the same `voe_results.csv`.
- **Launching the script stays with the user:** it passes VOE's Cloudflare check with a saved cookie and a disguised client. Claude reads the results, makes lists and builds.
- `check_answers.py` now reads as many numbered rounds as there are. A local build follows when the recheck is complete. Nothing goes live without a separate yes.

**Recheck of 6.1, complete 2026-12-26 (424 of 424 with a підчерга, no errors):** 345 are 6.1, **78 are now 1.1**, 1 is 1.1,6.1. Moved: Київський 1-й (34) and 2-й (7), Георгія Нарбута (14),
Нечуя-Левицького (13), Новопрорізна (9), Литовський (1). So the live map has about 79 buildings on 6.1 that must be 1.1.
**The user then started the long list for 26.12** (runs since 00:27); 345 of 1,819 asked by 01:08, 101 of the held answers came back.
**Trial build in the scratchpad with the answers up to 01:09:** 74.1% coloured (live: 72.1%), no outline or geometry changed. The final local build waits for the end of the run.

**The long list ended 2026-12-26 03:07:** 1,819 asked, 1,165 answered: 170 with a підчерга (6.1 158, 5.1 8, 1.1,6.1 3, 1.1 1), 995 no cut shown.
**654 came back «not found» between 02:30 and about 03:00 and are not real:** VOE's address search returned nothing even for streets it found the evening before; later rows worked again. The reason is not known.
The script counts them as failed, so its next start asks exactly these 654; `voeScript/grey.csv` can stay.

**The 654 were asked again 2026-12-26 09:32-10:57, all answered:** 74 with a підчерга (1.2 41, 6.1 21, 1.1 12), 580 no cut shown.

### Rounds 1-8, built and LIVE 2026-12-26 (user: «Go live»; `data/vinnytsia-rounds-1-8/`: `inputs/`, `out/`, `seed/`, `files.sha256`)
Rebuilt at 11:00 with the 654; it replaces the 74.4% build of the night.
- **Coloured 72.1% -> 74.8%** (grey 5,760 -> 5,207 of 20,654). 6,876 answers used, 233 held.
- Against the live map: 559 outlines gain a colour, 6 lose it (1.1, held because another house of the street lost that group), **81 are corrected** (79 of them 6.1 -> 1.1). No outline or geometry changed.
- Update: about 2,190 writes (14 streets in; 87 houses out, 637 in); it and its rollback were both tried on an SQLite copy.
- **Live as Worker version `efa5be31-0201-42cd-aa28-e486027aaa52`**, 2,012 rows written. Before the load the live rows equalled the old seed, after it the new one. 43 live addresses right.
- Restore point before the load: bookmark `00001168-00000004-0000514d-ec50a4c906ac9cce1402d520091f03a5`; prefer the rollback SQL.
- Checked: all 675 round 8 answers with a підчерга are in the build and equal VOE's raw replies; 341 Python tests.
- Checked with the live code (`6d22bf1`, unpacked outside the project) and this data: 1,116 JS tests, type check, web build. On a local D1, old seed + update equals the new seed
  (613 streets, 16,766 houses). At phone width: the map draws in colour with today's hours, the new street «проїзд Київський 1-й» is found, and house 5 answers 1.1, 16:00-18:00.
- **Not checked:** a real phone.
- **For 80%: about 1,080 more buildings.** Most silent houses can now only be in 4.1 or 4.2, so this needs a day with cuts there.

### Lists for round 9 (`docs/grey-houses/vinnytsia-round9/`, made again 2026-12-26 after the 654, by `vinnytsia_next.py`)
- `day-41-42.csv`, 2,307: for the first day with cuts in 4.1 and 4.2. Needs a fresh `voe_results.csv` (rename the old one to `voe_results_round8.csv`), or the script skips the silent ones as done.
- `day-other.csv`, 207: can also be in 2.1, 2.2 or 5.2, and 23 held 1.1. 184 of them are in the first list too, so make the lists again after a run.
- `check-groups.csv`: one known house per group, to ask first.

### Faults in the user's script `voe_fast.py`, and the fix (DONE 2026-12-24, user: «Fix the script»)
Found 2026-12-24 by running its own functions offline. The підчерга itself is read correctly; the address choice is wrong.
1. «1-й провулок Миколи Хвильового»: the type is not seen (name starts with «1-й»; «проїзд» and «тупик» are not in its type list at all), so it
   prefers «вулиця» even when VOE offers the right провулок. It also drops the number, so 1-й and 2-й look equal. 1,052 refused addresses, 64 streets.
2. No exact house: takes the first suggestion (1 -> 10, 24 -> 24А). 564 refused addresses.
3. Stops at the first search that returns anything, also by first name («Дениса Лабунського» -> «Дениса Бабія»), and sends only one apostrophe (VOE has ' and ’).
4. Does not save VOE's street and house, or the time asked. 5. Skips up to 30 rows after 5 «not found». 6. Counts emergency answers as done.

Done in `D:\Dev\code\voeScript`: new `voe_match.py` (type, number and name must agree; exact house only) with `test_voe_match.py`; `voe_fast.py` uses it, saves
`city_label, street_label, house_label, asked_at, suggestions`, no longer jumps, asks old emergency answers again, remembers a missing street, reads an optional
`voe_street`. Old version: `voe_fast.py.bak3_2026-12-24`. Nothing about cookies or the bot check changed. Checked: 10 tests, a dry run with a fake VOE, 10,152 real
name pairs (none of the 2,482 wrong ones accepted). **Not checked: a run against VOE itself.** `voe_name_check.py` is no longer needed for new results.
**For the import:** `check_answers.py` still reads names from `voe-names.csv`; for round 3 take them from the results file. Not a script fault: other spellings
(«Я. Мудрого»), new names, the disagreement of rounds 1 and 2.

## Round 2: what the user asks VOE again (lists made 2026-12-23)
All 12,049 addresses of the script's `grey.csv` were asked at least once. The first script never repeats an address that got any answer, so the new list
needs a fresh `voe_results.csv` (the old one is kept as `voe_results_round1.csv`). The user runs both scripts; this project does not.
Lists in `docs/grey-houses/vinnytsia-round2/`, made by `scripts/grey_houses/vinnytsia_round2.py`:
- `grey.csv`, 4,683: 2,723 answered during the emergency outage (most notices ran 18/12 - 24/12, so ask from 2026-12-25), 97 errors, 1,863 not found (last).
- `grey-low-priority.csv`, 1,616: no outage and no підчерга, though other houses showed theirs the same days; probably outside the schedule (not proven).
- `streets-to-check.csv`, 113 streets where VOE gave another name: by hand on its site. A «так» becomes a pair in `names_check.py`.
Later import: read round 1 and round 2 results together.

## Result of step 1 so far (snapshot 2026-12-23 19:02, the user's check was still running)
Source: `D:\Dev\code\voeScript\voe_names.csv` (columns `street_label`, `house_label` instead of `voe_street`, `voe_house`), read only.
Compared by street key and house key, strictly. The script picks streets and houses the same way as when the answers were saved.

| Addresses with a підчерга | New (4,859) | Live (956) |
|---|---|---|
| **Same street and house** | **3,117** | **922** |
| Different street name | 826 | 8 |
| Different house | 154 | 25 |
| Both | 84 | 1 |
| Name lookup failed | 6 | 0 |
| Not reached yet | 672 | 0 |

- The doubt was right: «2-й провулок Євгена Чикаленка» -> «вулиця Євгена Чикаленка», «вулиця Марії Примаченко» -> «вулиця Марії Гавриш», house 2 -> 20.
- Some of the 826 are the same street written shorter («Я. Мудрого», «В.Порика», «П.Тичини»): they can pass only through the written list of pairs.
  Surname only («вулиця Шевченка», «вулиця Михайловського») needs evidence that no other such street exists.
- **34 live houses do not match strictly;** 5 of them are «Дмитра Михайловського» -> «Михайловського», maybe the same street.

**Timing.** The Чернівці deploy of 2026-12-24 02:20 builds the web app from `data/out/`. So until it is done only `names_check.py` and its
tests may be written; `run.py` waits. The load waits for 2026-12-26 or later: Чернівці uses the daily writes on the 24th and 25th.

## Step 2. Build (after approval, once the CSV exists)
1. Copy both files to `data/vinnytsia/` (gitignored) when the script is not writing. Keep the live `voe-answers.csv` and seed as copies.
2. `scripts/import/vinnytsia/names_check.py` (pure, with tests): an answer passes only if
   - the street is the same: type, ordinal and name words, with initials or a word order VOE writes differently allowed only
     through a written list of pairs with evidence, as for Lviv;
   - the house is the same house key: no shorter, longer or neighbouring number.
   Everything else is dropped and listed with the reason.
3. `answers.py`: accept `,` as well as `;` between two підчерги. For the 6 houses, keep both підчерги.
4. `run.py`, then places and zones. The rest of a street stays grey; the PDF wins where it lists a house.
5. Update and rollback SQL. If the check refuses any live answer, that house goes grey again: `export_added.py` can only add,
   so use the shared `citylist/update.py`, which also removes. Its base is the seed that is live.
6. «Про застосунок»: the line about grey houses is removed altogether (user, 2026-12-23).

## Checks
- Python and JS tests, type check, web build.
- 50 random new buildings traced to the raw answer and VOE's names: 0 mismatches.
- 20 of them compared by the user with VOE's site.
- Every colour that changes or disappears is listed, with the reason. Other cities' files are byte-identical.
- Update, rollback, update on a local database: each state equals its seed.
- Local app at 375 px: a house on a new street, one with two підчерги, one on a «2-й провулок».

## Going live (a separate yes)
- About 20,000 writes if all pass (the first 962 houses took 3,868), out of the free 100,000 a day. Not in the same
  Kyiv day (from 02:00) as the Хмельницький load of 2026-12-23, to keep a margin.
- Note the restore point, load once, compare counts, deploy from this folder with every city's `data/out/` in place.
- Undo: `npx wrangler rollback <version before>` in `apps/worker`, then the rollback SQL.

## Who does it
One session, no subagents: the steps depend on each other.

## Not in this plan
- 2,289 addresses asked during an emergency outage, and about 2,060 not found, failed or not asked yet. A later file goes through the
  same steps; it should have VOE's names from the start.
- Changing the script, which is outside this folder.

## Questions, with my default
1. **Use of this file:** approved by the user 2026-12-23 for the 3,126 (asked as «approve using this file to build»).
2. **Step 1:** will you run the names check? Default: **yes, and nothing is imported before it**.
3. **Live answers that fail the check:** default **take them off the map**.
