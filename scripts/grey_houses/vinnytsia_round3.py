"""Вінниця, round 3: what the user asks VOE again, for the fixed voe_fast.py. No network.

    ./.venv/Scripts/python -X utf8 scripts/grey_houses/vinnytsia_round3.py <folder with the lookup script's files>

Reads voe_results_round1.csv, voe_results.csv (round 2) and voe_names.csv there, only reads.
Writes to docs/grey-houses/vinnytsia-round3/, in the columns the script reads:
- grey.csv: 60 houses with a normal round 1 answer (did VOE change it?), addresses on streets the old script did not
  find or took for another, then exact addresses with no outage shown.
"""
import csv
import sys
from collections import Counter, defaultdict
from pathlib import Path

from lists import DATA, ROOT, key_of, natural

from vinnytsia.names_check import address, read_names, reason_to_refuse

OUT = ROOT / "docs" / "grey-houses" / "vinnytsia-round3"
DISPUTED = ("Залізнична вулиця", "Варшавська вулиця", "Соняшникова вулиця", "Учительський провулок",
            "вулиця Євгена Коновальця")
PER_DISPUTED, SAMPLE = 7, 60


def read(path):
    with Path(path).open(encoding="utf-8-sig", newline="") as lines:
        return list(csv.DictReader(lines))


def write(name, columns, rows):
    OUT.mkdir(parents=True, exist_ok=True)
    with (OUT / name).open("w", encoding="utf-8-sig", newline="") as out:
        csv.writer(out).writerows([columns, *rows])
    print(f"{name}: {len(rows)} rows")


def usable(row):
    return bool(row["queue"].strip()) and row["status"] == "outage"


def best_answers(*rounds):
    """{address: row}: the latest round's row, but a normal підчерга is never replaced by a row without one."""
    best = {}
    for rows in rounds:
        for row in rows:
            old = best.get(address(row))
            if old is None or usable(row) or not usable(old):
                best[address(row)] = row
    return best


def sample(rows, live):
    """Round 1 answers to repeat: the disputed streets, then other streets, one house each, live and new in turn."""
    streets = defaultdict(list)
    for row in sorted(rows, key=lambda r: (key_of(r["street"]), natural(r["house"]))):
        streets[row["street"]].append(address(row))
    picked = [a for s in DISPUTED for a in streets.pop(s, [])[:PER_DISPUTED]]
    groups = [[], []]
    for houses in streets.values():
        middle = houses[len(houses) // 2]
        groups[middle in live].append(middle)
    left = SAMPLE - len(picked)
    for group, count in zip(groups, (left - left // 2, left // 2)):
        picked += [group[i * len(group) // count] for i in range(min(count, len(group)))]
    return picked


def main(folder):
    folder = Path(folder)
    first = read(folder / "voe_results_round1.csv")
    second = folder / "voe_results_round2.csv"  # its name once round 3 has started
    second = second if second.exists() else folder / "voe_results.csv"
    names = read_names(read(folder / "voe_names.csv"))
    live = {address(r) for r in read(DATA / "vinnytsia-more" / "inputs" / "voe-answers-live.csv")}
    exact = lambda row: reason_to_refuse(row, names.get(address(row))) is None  # noqa: E731
    repeat = sample([r for r in first if usable(r) and exact(r)], live)

    answers = best_answers(first, read(second))
    good = Counter(row["street"] for row in answers.values() if exact(row))
    wrong, silent, left_out = [], [], Counter()
    for asked, row in answers.items():
        named = names.get(asked)
        reason = reason_to_refuse(row, named)
        if reason is None:
            if row["status"] == "no_outage":
                silent.append(asked)
        elif named and "street" in reason:
            wrong.append((asked, "wrong street"))
        elif good[row["street"]]:  # the right street was found, so the house itself is missing at VOE
            left_out["house missing on a street VOE has"] += 1
        else:
            wrong.append((asked, "not found"))
    order = lambda a: (key_of(a[1]), natural(a[2]))  # noqa: E731
    wrong.sort(key=lambda item: order(item[0]))
    silent.sort(key=order)
    # The lookup script wants the very same name; where VOE only writes an initial differently, tell it VOE's.
    spelling = {a: n["street_label"] for a, n in names.items()
                if reason_to_refuse({"street": a[1], "house": a[2]}, n) is None}
    rows = [(a, "repeat") for a in repeat] + wrong + [(a, "no outage shown") for a in silent]
    write("grey.csv", ["town", "street", "house", "why", "voe_street"],
          [[*a, why, spelling.get(a, "")] for a, why in rows])
    print(Counter(why for _, why in rows), dict(left_out), "streets", len({a[1] for a, w in wrong}))


if __name__ == "__main__":
    main(sys.argv[1])
