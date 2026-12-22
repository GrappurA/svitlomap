# Lviv: add the answers from the user's LOE script

**Status: LIVE since 2026-12-22 18:23 (Worker `9d1aa0a2`), update loaded: do not load it again.** Committed.

Source: the user's cleaned file `D:\Dev\code\voeScript\poweron\data\results_clean.csv` (43 rows, given 2026-12-22; read only, never changed).
It replaces `results.csv`, described below. Goal: colour the grey buildings it
gives an exact answer for, and make those addresses findable in search.

## What the file holds (checked 2026-12-22, run of 17:41)
5,598 rows: the 20 of a first test and one full run of `grey.csv` (5,578).

| Rows | What | Use |
|---|---|---|
| 4,694 | `accounts_error`: LOE answered HTTP 429. Only 5 streets were really read | none |
| 660 | `not_found` | none |
| 151 | `ok`, one підчерга | **42 rows usable, 40 buildings**, see below |
| 33 + 19 | `Не входить`; several answers | stay grey |
| 41 | street not found, 35 of them Сокільники | none |

**Why only 42 of 151.** 104 are answers for **another street**: `match_street.py` counts an initial as a full match, so
«Личаківська», «Лісна» and «Лемківська» were looked up on «Цегельського Л.», «Козацька» on «Скидана К.», «Базарна» on
«Хмельницького Б.». Of the other 47, 4 repeat the test run and 1 (Юрія Руфа 35/2) is the answer of house 35.
The same mistake is in 2,100 of the 4,694 failed rows, so a rerun without a fix would give more wrong answers.

**The usable ones:** Юрія Руфа, 28 addresses (all 4.1); Хмельницького Б., 14 (3.1 and 4.1). All 40 buildings are grey today:
30 get 4.1, 10 get 3.1.

**How far to trust them:** on the 5 streets read, LOE's site and its PDF agree on 254 of 276 houses both have. Of the 22 others,
2 name a different підчерга (Хмельницького 248-Б and 289); the rest differ in part, for example PDF 4.1, site «Не входить».

## Rules
- Every row of the clean file is checked against the script's saved raw answers (`data/accounts/`): exact street name, exact house
  number, same підчерга. 42 rows pass (40 buildings); any other number stops the import.
- Юрія Руфа 35/2 is left out: LOE's site has no such house, the script gave it the answer of house 35.
- One підчерга only. «Не входить», mixed and missing answers stay grey.
- Only the buildings in «id будівель» of `grey.csv`, and only while grey. What the PDF colours never changes.
- `grey.csv` is not written to.

## Built 2026-12-22
- Inputs copied to `data/loe-answers/`: `answers.csv` (the clean file), `list.csv` (`grey.csv`, for the ids), `streets.json` and
  two `street-<id>.json`. Not in `data/loe-saved` as first planned: that would have brought in the answers of 2026-12-13 too.
- `scripts/import/addresses/`: `answers.py` (check a row), `answers_file.py` (read the folder; stops if any row but 35/2 is refused),
  `overlay.py` (colour, house, position), tests for the first and last; `run.py` calls them, `export_update.py` writes the update.
- **Cause found:** the register says «вулиця Б. Хмельницького» and «вулиця Ю. Руфа», the PDF «Богдана Хмельницького» and «Юрія Руфа»,
  and the matcher did not link them. 31 of the 42 addresses are in the PDF, all with the same підчерга; 11 are new. The names are linked
  for these answers only (`STREETS` in `answers_file.py`; same street: 194 of 203 shared numbers lie within 100 m).

| Check | Result |
|---|---|
| Buildings changed | 40, exactly the expected ones (30 get 4.1, 10 get 3.1); none lost or changed a colour |
| Database update | 11 houses added, 25 get a position; about 183 writes |
| Update, rollback, update on a scratch D1 | row counts, positions and sums return to each state |
| Live rows of both streets (read only) | all 253 equal the baseline, so the 1,036 missing positions are not touched |
| Block background | +4.83 ha coloured, 0.03 ha uncoloured, 0.08 ha 6.1 -> 4.1, 0.09 ha mixed -> 3.1 |
| Places | 5 gained a підчерга, none lost one |
| Python 301, JS 926 tests, type check, web build | passed |
| Other cities' files | unchanged |
| Local app | search finds Юрія Руфа 35-В, 4.1; the API also Хмельницького 36 and 172/1; 35/2 is not listed |

Not checked: a real phone; the new colours on the map one by one.

## Going live (done)
Loaded `data/seed/lviv-loe-answers/lviv_update.sql` (133 writes), then deployed. Live checks: [session-handoff.md](session-handoff.md).
Rollback: `lviv_update_rollback.sql` in the same folder. Copy of the files as they were: `data/lviv-before-loe-answers/`.

## Possible next step
Linking the two register names for every building would colour 9 more grey ones from the PDF, with no new data. Not done: outside the approved 40.

## Not in this plan
- **The 40 or so answers saved on 2026-12-13** (`data/loe-saved`): the user gave only the clean file. Can be added later the same way.
- **The other 4,694 rows.** The 429 comes with LOE's Cloudflare bot check ([data-sources.md](data-sources.md)); we do not get around it.
  What is left: looking up by hand in `grey.csv`, or asking LOE for the list.
- Changing the script: it is outside this project folder.
