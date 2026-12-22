# Lviv: put the hand-checked LOE answers on the map

**Status: draft 2026-12-22, waiting for approval. Nothing is built, but [loe-scraper-plan.md](loe-scraper-plan.md) made `answers.py` and `overlay.py`, which this can extend.** Going live needs a separate yes.

Goal: what the user writes in `loe-all.csv` ([grey-houses/README.md](grey-houses/README.md)) colours exactly the buildings of
that row, and the address is found in search. A partly filled file works, and the import can be run again as more is filled in.

## Rules
| «ваша відповідь» | Result |
|---|---|
| One підчерга, 1.1 to 6.2 | Coloured, and found in search |
| Several (`4.1;5.2`) | Striped, as such buildings are today |
| `Не входить`, `Інший ОСР`, `not in the list` | Stays grey; counted in the report |
| A підчерга together with `Не входить` | Stays grey, listed (question 1) |
| Anything else | **The import stops** and names the row. Nothing is guessed |
| Empty | Not checked yet; skipped |

- **By id, never by name.** An answer colours only the buildings in «id будівель». Ids, street and house come from our own
  copy of the list, found by «№»; from the filled file only «№» and «ваша відповідь» are used. So a street or house that
  Excel changed cannot move an answer to another building.
- **Only grey buildings.** What LOE's PDF colours never changes. If a listed building has a colour by then, it is reported and left alone.
- A building with several addresses gets every підчерга found for them, the same rule the register follows now.
- The 24 rows «будівлі далеко одна від одної» are held back and listed; each needs a look at the map first.
- A street whose answers all differ from the PDF's on that street is listed before loading. Known case: Брюховицька (PDF 2.1, site 1.1).
- The answers belong to LOE's list of 2026-10-01 to 2027-04-01. With a new PDF the import refuses them until they are checked again.

## Excel
Typed into a plain CSV, `4.1` can turn into a date (4 January), depending on Excel's language; a house such as `3/5` can too. So:
- Step 1 gives an Excel file, `loe-all.xlsx`, whose cells are text and which has a list of allowed answers to pick from.
- This needs one new Python package, `openpyxl`, in `scripts/import/requirements.txt`; the app is not affected.
- The import also reads the CSV, with `,` or `;` between columns. A date there stops it with the row number; it is not converted.

## Steps
1. **`loe-all.xlsx`** from the current `loe-all.csv`, keeping any answers already typed. A copy of the list as it is now goes to
   `data/loe-answers/list.csv` and is never edited: that is where the ids come from.
2. **`scripts/import/addresses/answers.py`** (pure, with tests): one answer text -> підчерги, a grey reason or an error; checks
   for unknown and repeated «№» and for ids no longer on the map.
3. **`answers_file.py`**: reads the filled xlsx or CSV, and the saved answers of 2026-12-13 in `data/loe-saved` (about 40 grey
   addresses with one підчерга) through the same rules.
4. **`overlay.py`** (pure, with tests), used by `run.py` after today's colouring: adds the colour, the house row with its position
   and, for streets missing from the PDF (77 in the list), the street under LOE's name with the map's name as search words.
   With no answers file the output is byte for byte what it is today.
5. Rebuild addresses, places, zones. Report: coloured, grey by reason, held back, buildings and block area that gained or changed.
6. Update and rollback SQL with `export_update.py`, tried on a local copy first. It starts from what the live database holds:
   today that is `data/lviv-before-spellings/`, so if `lviv_update.sql` is still not loaded, both go in as one file.

If all 5,543 Lviv rows got an answer, that is about 17,000 writes, plus streets, out of the free 100,000 a day.

## Checks before asking to go live
- Python and JS tests, type check, web build.
- Every imported answer is on every id of its row and on no other building (all rows, not a sample).
- No building loses or changes a colour. The other cities' files are unchanged.
- Update, rollback, update again on a local database: each state equals its seed.
- In the local app: one house on a street new to the map, one striped building and one saved answer, by search and on the map.
- 20 imported rows compared by the user with LOE's site.

## Going live (a separate yes)
Note the restore point, load the update once, compare counts, deploy the web app. Not at 02:20 Kyiv on 2026-12-23 (the
Хмельницький load), and count its 52,100 writes. **A deploy from this folder also carries Полтава's new map**: decide that first.

## Who does it
One session, no subagents: the steps depend on each other. Steps 2 to 4 can be built and tested on the saved answers before the user fills in anything.

## Questions, with my default
1. **A підчерга together with «Не входить»** (4 saved addresses): keep grey, since part of the building is not cut. Default: **grey**.
2. **First trial:** import the saved answers plus the first few streets, look at the map, then go on. Default: **yes**.
3. **Сокільники:** 306 grey buildings match LOE's PDF exactly, and 35 rows of the list are there too. The app treats a town outside
   Lviv as a village with one підчерга, which does not fit. Default: **its own plan**; this import keeps those 35 answers and does not use them.

## Not in this plan
- Showing «Не входить» or «Інший ОСР» in the app. The answers are kept, so it can be added later.
- Any request to LOE's site by a script.
