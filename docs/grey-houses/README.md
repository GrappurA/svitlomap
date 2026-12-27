# Grey houses to look up by hand (snapshot of 2026-12-22)

Addressed buildings that the map leaves uncoloured. Open the CSV files in Excel.

## What to open
| Town | File | Addresses / buildings | Look up at |
|---|---|---|---|
| Львів | `lviv.csv` | 4,849 / 4,928 (164 already answered, marked) | <https://poweron.loe.lviv.ua/shedule-off>: town «Львів (Львівська ОТГ)», street, house |
| Вінниця, Стрижавка | `vinnytsia.csv` | 3,623 / 3,645 | <https://disconnection.voe.com.ua> |
| Вінниця, asked during an emergency outage | `vinnytsia-emergency.csv` | 1,816 / 1,820 | same; ask again when there is no emergency outage |
| Хмельницький, street not found only (low priority) | `khmelnytskyi-streets.csv` | 893 / 906 | <https://hoe.com.ua/shutdown/queue> |
| Полтава, street not found only (low priority) | `poltava-streets.csv` | 300 / 314 | the address search on poe.pl.ua, probably <https://www.poe.pl.ua/disconnection/power-outages/> (page not opened) |

## Вінниця, round 2 (2026-12-23): `vinnytsia-round2/`
Newer than the two Вінниця files above. See «Round 2» in [the plan](../vinnytsia-more-answers-plan.md).

## Вінниця, round 6 (2026-12-25): `vinnytsia-round6/`
281 houses on streets VOE writes in another way, and 4 to test 5.2. See «Result of step 1» in [the plan](../vinnytsia-more-answers-plan.md).

## Вінниця, round 7 (2026-12-25): `vinnytsia-round7/`
Three lists, take one by the groups with cuts that day; replaces `vinnytsia-round4/grey-later.csv`. See «Lists for round 7» in [the plan](../vinnytsia-more-answers-plan.md).

## Вінниця, round 8 (2026-12-25): `vinnytsia-round8/`
Replaces round 7 (asked, 23 answers). First `check-groups.csv`, 12 known houses, then one long list. **For 26.12: `day-26-dec.csv`** (1,819).

## Вінниця, round 9 (2026-12-26): `vinnytsia-round9/`
Replaces round 8 (asked in full). `day-41-42.csv` (2,307) for a day with cuts in 4.1 and 4.2; `day-other.csv` (207). See «Lists for round 9» in [the plan](../vinnytsia-more-answers-plan.md).

## Everything LOE can be asked (2026-12-22): `loe-all.csv`
Made by `scripts/grey_houses/all_loe.py`; the script stops if the file exists, so answers are safe. It holds the two lists below
and also addresses only the city register knows, and 35 houses in Сокільники.
- **The user fills in `grey.csv`**, a copy of `loe-all.csv` made 2026-12-22 (same rows and «№»). `loe-all.csv` stays the clean original.
- «черговість» 1: the whole street is missing from LOE's PDF, check first. 2: only the number is missing.
- «вулиця на сайті» with «або»: the site has several spellings, try each.
- «увага»: a several-address building gets every підчерга found; «далеко одна від одної» needs a look at the map before use.
- Do not change «№» or «id будівель»: the import must colour by those ids, never by street name. The import is planned: [loe-answers-plan.md](../loe-answers-plan.md).
- **Before typing, format «ваша відповідь» as Text in Excel**: `4.1` can turn into a date.

## Lviv shortlist (2026-12-22), a smaller start
- `lviv-to-check.csv`: 592 addresses on 60 streets that LOE's site has and its PDF does not. Check these first.
- `lviv-street-tests.csv`: two houses on each street with 10 or more grey addresses where only numbers are missing.
  If one gets a підчерга, do that street's other houses from `lviv.csv`; if both are missing, skip the street.

Made once from `lviv.csv`; `export.py` does not remake or overwrite them.

## How to fill «ваша відповідь»
- The підчерга as shown: `4.1`. Two of them: `4.1;5.2`.
- `Не входить`, if the site says the house is outside the schedule.
- `not in the list`, if the site has no such street or house. Do not take a neighbouring number or a similar street.
- If the site has the street under another name, write that name next to the answer.

## Where to start
- **Львів** (857 streets; the 50 biggest hold 38% of the grey buildings): Старознесенська (106), Личаківська (84),
  Глинянський Тракт (74), Шевченка Т. (73), Замарстинівська (61), Зелена (61), Городоцька (58), Куликівська (56).
  Most of these have the street in LOE's list and the number missing (4,038 of 4,849), so expect many `not in the list`.
  Try about 20 houses from a few streets before doing more.
- **Вінниця**: your script (`D:\Dev\code\voeScript`) was still running. Let it finish first: 2,061 addresses here are
  «скрипт ще не питав». By hand, start with «скрипт: не знайшов», where the site may spell the street another way:
  Димчука, Володимира Киянка, тупик Маяковського, Олени Теліги, Пʼятничанська, Виноградна.
- **Хмельницький**: a sample of 6 grey houses on unmatched streets got no підчерга. Try 10 before doing more.
- **Полтава**: a script already asked the company's form; only streets it could not find are listed here.

## Left out
| What | Why |
|---|---|
| Івано-Франківськ | a script was asking the company's form ([result](../frankivsk-form-result.md)) |
| Оброшине | every building already has a colour (4.2) |
| Хмельницький, street found but number missing | the form lets you choose only from its own house list; 0 of 14 sampled gave a підчерга ([research](../more-sources-research.md)) |
| Полтава, other grey houses | already asked: no such house, several connections or no підчерга ([plan](../poltava-form-plan.md)) |
| Вінниця, 3,894 buildings | your script already has their підчерга; they are not on the map yet |
| Вінниця, 1,854 buildings | already answered without a підчерга |
| Buildings with no address on the map | there is nothing to type into a lookup |

## Columns
місто, вулиця на сайті (Львів only, where known), вулиця на мапі, будинок, будинків на мапі, чому сірий,
уже відома відповідь, ваша відповідь. Rows with something in «уже відома відповідь» for Львів need no lookup.
For Вінниця that column says what your script got. A few Полтава numbers come from a map address point and are
written without the hyphen («4А» for «4-А»).

## Make the lists again
    ./.venv/Scripts/python -X utf8 scripts/grey_houses/export.py
    ./.venv/Scripts/python -X utf8 scripts/grey_houses/check.py

This overwrites the CSV files, **including your answers**: save a filled file under another name first.

## Checked
No network. For every row, the current map has no colour on that address; no address appears twice; 20 random rows per
town were traced back to a grey OSM building (Полтава: 19; the other one, Степана Халтуріна 5, gets its address from a
map address point, so the check cannot trace it). Totals match the grey counts. **Not checked:** any address against a company's site.
