# Вінниця address → підчерга data: input and output spec

Status: **draft spec, 2026-12-19; control sample built 2026-12-20. The answers import was built 2026-12-21 in a simpler
form that reads the user's CSV directly: [vinnytsia-voe-answers-plan.md](vinnytsia-voe-answers-plan.md).** Goal: cut Вінниця's grey share (58.7%, bar ≤25%).

## Scope
Two files and the steps on our side. The source of the answers is left open: an export or feed from
VOE, residents' answers, or lookups by hand.

**Not covered: fetching from `disconnection.voe.com.ua`.** It sits behind a Cloudflare bot check, and we
do not get around it (see [data-sources.md](data-sources.md)). Automated lookups there need VOE's
permission.

    OSM + VOE PDF -> [1 export] -> grey-addresses.csv -> (source) -> answers.csv -> [2 import] -> map + seed

Both files: UTF-8, comma-separated, header row, quotes where needed, in `data/vinnytsia/` (gitignored).

## Input: `grey-addresses.csv`
One row per grey address, streets with the most grey buildings first. About 12,070 rows.

| Column | Example | Meaning |
|---|---|---|
| `address_id` | `вулиця чикаленка євгена/15А` | stable id: street key + `/` + house key; returned unchanged |
| `town` | `Вінниця` | always Вінниця; a row with any other town is an error, not looked up |
| `street` | `вулиця Євгена Чикаленка` | OSM `addr:street`, as written |
| `house` | `15а` | OSM `addr:housenumber`, as written |
| `lat`, `lon` | `49.23310`, `28.46820` | centre of the outline, 5 decimals (example values) |
| `reason` | `street_unlisted` | or `house_unlisted` (street is in the PDF, this house is not) |
| `street_grey` | `153` | grey buildings on the street, for choosing what to do first |

- Same grey rule as the coverage report. Several outlines with one address give one row.
- An OSM number holding several houses («53;55») gives one row per house key.
- Numbers our parser cannot read («355-3») are left out and counted in the printed summary.
- Option `--streets N`: only the N largest streets. 154 fully answered streets from those missing in the
  PDF would reach the 25% bar.

Стрижавка is out of version 1: only 173 of its buildings have an address in OSM.

## What data is needed from the source
What we need, not what VOE is known to show: we have not seen its lookup's results.

| # | Data | For | Needed? |
|---|---|---|---|
| 1 | підчерга (`1.1` to `6.2`), all of them if several | each address in `grey-addresses.csv` | **must** |
| 2 | the address the source matched: town, street with type, house | each answer | **must**, to catch wrong matches |
| 3 | "address not known" as a clear answer | each address without a підчерга | **must** |
| 4 | date of the answer | each answer | **must** |
| 5 | the source's full street list for Вінниця | once | useful: fixes renamed and misspelled streets |
| 6 | the source's house list per street | each street needed | useful: shows houses OSM lacks |
| 7 | 1-6 for Стрижавка | the whole town | later: OSM has only 173 addresses there |

Not needed: outage hours (Svitlobot has them), coordinates and outlines (OSM), and anything about
customers (names, accounts, EIC codes, phones, debts).

1-4 go into `answers.csv`. For 5-6, if available: `source-houses.csv` with
`town, source_street, house, subqueue, checked_on`. It holds **every** house the source lists, also with
no known підчерга (`subqueue` empty) or missing from OSM; `house` is empty when only the street is known.

### If the source shows the підчерга, trust it
No schedule comparison. Check instead with a control sample: 50 houses whose підчерга the PDF gives, spread
over all 12. At least 48 should match; look into every mismatch before using the rest.

Built 2026-12-20: `scripts/import/vinnytsia/export_control.py` (rules in `control.py`) writes two files:
- `control-addresses.csv`: 50 houses in the columns of `grey-addresses.csv` (`reason` = `control`,
  `street_grey` empty). Give this one to the source.
- `control-expected.csv`: `address_id,subqueue`, the PDF's answers. Keep it on our side.

4-5 houses per підчерга. 47 are named in the PDF house by house (or as the end of a range); 3 of the four
in 4.2 stand on streets the PDF gives whole to 4.2. Some streets repeat where a підчерга has few.

### If it shows only hours
The підчерга would have to be worked out from the 12 schedules (one per підчерга). They are **not** in VOE's
PDF, which only lists addresses. They are Svitlobot's `vinnytsia/<1.1..6.2>.json` (GitHub, CC BY 4.0,
links in [data-sources.md](data-sources.md)), with a `history/` archive. Rules: compare the same date and
about the same update time; an answer counts only when exactly one підчерга fits every compared day, else
`unclear`; days without outages prove nothing. Svitlobot and other sources disagreed on 18-19 December
2026, so run the control sample first.

## Output: `answers.csv`
One row per address. Several підчерги go in one cell, sorted, split by `;` with no spaces: `1.1;4.1`.

| Column | Example | Rule |
|---|---|---|
| `address_id` | `вулиця чикаленка євгена/15А` | required, from the input file |
| `status` | `found` | `found`, `not_found` (source does not know it), `unclear` (several matches) |
| `subqueue` | `3.2` | `1.1` to `6.2`, several as `1.1;4.1`; required for `found`, else empty |
| `source` | `voe` | `voe` (official answer) or `resident` |
| `source_street` | `вул. Чикаленка Є.` | the source's spelling, optional; helps find wrong matches |
| `checked_on` | `2026-12-19` | required, ISO date |

- Failed requests or missing answers are **not** `not_found`: leave the row out, so it stays open.
- No personal data: no names, account numbers, EIC codes or phones, and no raw responses.
- Rows may come in any order and in parts; the import reads what is there.

Example (made-up answers):

    address_id,status,subqueue,source,source_street,checked_on
    вулиця чикаленка євгена/15А,found,3.2,voe,вул. Чикаленка Є.,2026-12-19
    вулиця барвиста/4,not_found,,voe,,2026-12-19

## Our side
1. **Export** (`scripts/import/vinnytsia/export_grey.py`): writes the input file from the existing
   street plans and outlines. No network.
2. **Reader** (`scripts/import/vinnytsia/answers.py`, pure, with tests): checks the rows and returns
   `{(street key, house key): subqueues, source, date}`. A bad row is skipped and reported by line number;
   a wrong header stops the run.
3. **Merge** in `run.py`, before colouring. Without `answers.csv` the output stays byte-identical.

Which answer wins for one house:

| Case | Result |
|---|---|
| only an answer | use it |
| same as the PDF | no change |
| `voe` differs from the PDF | the newer of `checked_on` and the PDF's date (2026-09-28); listed in the report |
| `resident` differs from the PDF | the PDF |
| `voe` and `resident` differ | `voe` |
| residents disagree | stays grey, listed in the report |
| one answer with several підчерги | «кілька черг» |
| repeated rows for one address, different dates | the latest date |
| repeated rows, same date, different підчерги | rejected, listed in the report |

Only answered houses get a colour. No spreading to the rest of a street: 51 of the 172 streets that VOE
lists with numbers have more than one підчерга.

The seed (`vinnytsia_addresses.sql`), `streets.json` and `buildings.geojson` must all take the merged
answers, with new `streets` rows for streets VOE's PDF lacks. Then places and zones are re-run
([running.md](running.md)).

## Done when
- The export's grey count equals the coverage report's, apart from duplicates and unreadable numbers,
  which it prints.
- Export → filled test file → import colours exactly the answered houses.
- Tests cover every row of the «which wins» table, bad rows and a missing file; Lviv outputs unchanged.
- The report prints: rows read, used, `not_found`, `unclear`, rejected, conflicts, and grey before/after.
- 20 random answers checked by hand against the source before any of it goes live.

## Open questions
1. Show `resident` answers as «ймовірно»? Needs a new field in the house data and the UI. Until decided,
   import only `voe` rows.
2. How often to refresh? Proposal: when VOE publishes a new list.
