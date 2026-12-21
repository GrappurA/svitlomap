# Вінниця: add the user's VOE answers (built 2026-12-21, not deployed)

User, 2026-12-21: «i've got these streets data, add them to vinnytsia». File: `D:\Dev\code\voeScript\voe_results.csv`
(snapshot of 2026-12-21 18:02, 1,851 rows). Approved the same day («Build it»).

## What the file gives (dry run, no project files written)
- 1,703 different addresses on 44 streets, all from our `grey-addresses.csv`. **974 have a підчерга**, on 27 streets,
  24 of them not in VOE's PDF. All 974 match an OSM address; none repeats with a different підчерга, none is in the PDF.
- 975 more buildings get a colour: **grey goes from 58.7% to 54.0%** of addressed buildings (20,654).
- The other addresses stay grey: house or street not found, a planned answer without a підчерга, or an emergency outage
  (VOE then shows no підчерга).
- **6 houses have two підчерги in VOE's full answers, but the CSV kept only the first:** Богуна 84 and 117,
  Чикаленка 153, Білоконя 15, Брацлавська 14, Бабія 48. `voe_results_full.jsonl` beside the CSV has both.
- Good sign: the hours VOE showed agree between houses of one підчерга, apart from changes during the day.
- Not checked: the 50-house control sample. The file holds only houses the PDF lacks, so nothing overlaps the PDF.

## Where the data comes from
The file was collected by a script from VOE's address lookup, which sits behind a Cloudflare bot check. Our docs say not to
get around it without VOE's permission ([data-sources.md](data-sources.md)). Using the file on the public site is the
user's decision; if approved, it is recorded there as an exception for this file. The build does not run or
change that script, and copies no cookies or browser profile.

## Steps
1. **Copy** the CSV to `data/vinnytsia/voe-answers.csv` (gitignored) and write the 6 two-підчерга houses as `2.2;5.1`.
2. **Reader** `scripts/import/vinnytsia/answers.py` (pure, with tests): takes rows with a підчерга, checks `1.1`-`6.2`, reports
   bad rows by line number, stops on a wrong header or on two different answers for one address.
3. **Merge** in `run.py`: an answer colours only that house, and only if the PDF does not list it. A difference from
   the PDF is reported and the PDF stays. The rest of the street stays grey. Without the file the output is unchanged,
   byte for byte. New streets go into `streets.json` and the seed, so search finds them. The report prints rows read,
   used, rejected, and grey before and after.
4. **Small database file** `data/seed/vinnytsia_added.sql`: only the rows the new seed adds to the old one (about 980 houses
   and 24 streets, an estimated 4,000 writes). It stops if any old row changed. A full reload would rewrite all 9,844
   rows and needs migration `0007` first; this does not.
5. **Re-run** the Вінниця places and zones. Lviv's files must stay unchanged.
6. **Check:** hours in VOE's answers against Svitlobot's per підчерга; Python and JS tests, type check, build; Browser pane at
   375 px: a house on Садовського, Миргородського and Чикаленка, the address search for them, a two-підчерга house.
7. **Docs and commit** on `ux-fixes`: this file, address spec, data-sources, running, handoff.
8. **Deploy, only on the user's separate go:** load `vinnytsia_added.sql` (and places, if they changed) `--remote`, then deploy.
   Rollback of the app: `npx wrangler rollback 082c8a60-da13-43e5-b53f-772d3f13e315`; the added rows can stay.

The «Про застосунок» line «Понад половина будинків поки сірі» stays true at 54.0%.
A later, larger CSV goes through the same steps from 1.

Built in the main session (Opus 5.5), no subagents: the steps are few and depend on each other.

## Result (built 2026-12-21, NOT deployed)
- **Import:** 956 of 956 answers used, 0 rejected, 20 new streets; grey 58.7% -> **54.1%** (12,121 -> 11,164 buildings).
  First built with 974; 7 wrong and 11 doubtful ones dropped the same day, see «Wrong matches» below.
  Without the answers file the three outputs are byte-identical to before. Lviv's files are unchanged.
- **Database file:** `vinnytsia_added.sql`, 20 streets and 962 house rows; loads into the local database.
  `vinnytsia_places.sql` did not change, so it needs no loading.
- **Tests:** 151 Python tests (11 new) and the type check pass; JS has only the known CC BY credit failure. Build passes.
- **Hours against Svitlobot (2026-12-21):** for 7 of 11 підчерги every version VOE showed is also in Svitlobot's history
  of the day. For 1.1, 1.2, 2.1, 2.2 one in-between version is missing there; it lies between two that match.
  3.1/3.2 and 5.1/5.2 had the same hours in VOE's answers, so this cannot tell those pairs apart. 4.1 is not in the file.
- **Seen locally at 375 px (headless Edge):** Садовського and Чикаленка coloured; the search finds Садовського 10
  (5.1) and Чикаленка 153 (2.2 and 5.2, «кілька підчерг»). By API: Миргородського 7, Бабія 48.
- **Not checked:** a real phone; the control sample; answers by hand against VOE's site.

## Wrong matches in the lookup file (found 2026-12-21)
When the lookup script found no match for a street or house, it could take another one. `voe_fast.log` shows where.
The numbers in the dry run above are from before this was known.
- **Dropped, 7 answers** (approved by the user, passed on by another session, checked in the log): 2-й проїзд Гната Юри 3, 5, 7
  and 2-й проїзд Черняховського 2, 3, 5-А (VOE answered for «провулок 2-й 50 річчя Перемоги»); 1-й провулок
  Омеляна Грабця 5 (answered for «проїзд 1-й Автомобілістів»). Only `data/vinnytsia/voe-answers.csv` was changed.
- **Dropped, 7 doubtful answers** (user, «Drop them»): 2-й провулок Франка 2, 3, 5, 7, 9, 11, 13 at 5.1; VOE's PDF gives «пров. 2-й І.Франко» to 4.1.
- **Neighbouring number**, 10 answers («weak house match»). Six are kept. Five agree with that house's own
  answer: Миргородського 9-А, 86-А, 113-А, Садовського 23А, Зелений пров. 11-А. So does Чикаленка 44/1 (44А).
  Four had nothing to compare with and were **dropped** too: Бабія 37-А, Прибережний тупик 2-А and 4-А, Коріатовичів 114 к5 (114/2).
- **Cannot be ruled out:** other wrong picks. The script warns only when no longer word is shared, and does not save the street
  it chose. A later file should carry VOE's own street and house name for each answer.
