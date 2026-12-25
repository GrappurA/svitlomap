"""Вінниця: what the user's lookup script should ask again, and streets to check by hand. No network.

    ./.venv/Scripts/python -X utf8 scripts/grey_houses/vinnytsia_round2.py <folder with copies of voe_results.csv,
        voe_names.csv and voe_results_full.jsonl>

Writes to docs/grey-houses/vinnytsia-round2/, in the columns the script reads (town, street, house):
- grey.csv: answers given during the emergency outage, then lookups that failed;
- grey-low-priority.csv: answers with no підчерга and no emergency notice;
- streets-to-check.csv: streets where VOE's lookup gave another street, to look up on its site by hand.
Addresses the first checked batch colours (data/vinnytsia-more/) are left out.
"""
import csv
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

from lists import DATA, ROOT, house_key, key_of, natural

from vinnytsia.names_check import address, read_names, reason_to_refuse

OUT = ROOT / "docs" / "grey-houses" / "vinnytsia-round2"
COLUMNS = ["town", "street", "house", "why"]


def read(path):
    with Path(path).open(encoding="utf-8-sig", newline="") as lines:
        return list(csv.DictReader(lines))


def write(name, columns, rows):
    OUT.mkdir(parents=True, exist_ok=True)
    with (OUT / name).open("w", encoding="utf-8-sig", newline="") as out:
        csv.writer(out).writerows([columns, *rows])
    print(f"{name}: {len(rows)} rows")


def with_notice(path):
    """Addresses whose raw answer carried a company's notice (the emergency one)."""
    found = set()
    with Path(path).open(encoding="utf-8") as lines:
        for line in lines:
            entry = json.loads(line)
            if (entry.get("response") or {}).get("notification"):
                found.add(address(entry["input"]))
    return found


def last_answers(results):
    """{address: row}; the script asks again only after a failure, so the last row is the best."""
    return {address(row): row for row in results}


def reason(row, notices):
    """(order, text) of a list row, or None for an address whose підчерга is known."""
    status = row["status"]
    if status == "emergency_outage":
        return (0, "emergency, queue shown") if row["queue"].strip() else (1, "emergency")
    if row["queue"].strip():
        return None
    if address(row) in notices:
        return 1, "emergency"
    if status in ("error", "invalid"):
        return 2, "lookup error"
    return (3, "not found") if status == "not_found" else (4, "no outage, no queue")


def main(folder):
    folder = Path(folder)
    answers = last_answers(read(folder / "voe_results.csv"))
    names, notices = read_names(read(folder / "voe_names.csv")), with_notice(folder / "voe_results_full.jsonl")
    coloured = {(key_of(r["street"]), house_key(r["house"]))
                for r in read(DATA / "vinnytsia-more" / "inputs" / "voe-answers.csv")}
    again, other = [], defaultdict(Counter)
    for asked, row in answers.items():
        if (key_of(row["street"]), house_key(row["house"])) in coloured:
            continue
        why = reason(row, notices)
        if why:
            again.append((why, asked))
        given = names.get(asked)
        if given and "street" in (reason_to_refuse(row, given) or ""):
            other[row["street"], given["street_label"]][bool(row["queue"].strip())] += 1
    again.sort(key=lambda item: (item[0][0], key_of(item[1][1]), natural(item[1][2])))
    rows = [(order, [*asked, text]) for (order, text), asked in again]
    write("grey.csv", COLUMNS, [r for order, r in rows if order < 4])
    write("grey-low-priority.csv", COLUMNS, [r for order, r in rows if order == 4])
    write("streets-to-check.csv",
          ["вулиця на мапі", "VOE дала", "адрес", "з них з підчергою", "та сама вулиця? (так / ні / назва на сайті)"],
          [[asked, given, sum(n.values()), n[True], ""]
           for (asked, given), n in sorted(other.items(), key=lambda i: (-i[1][True], i[0]))])
    print(Counter(r[3] for _, r in rows))


if __name__ == "__main__":
    main(sys.argv[1])
