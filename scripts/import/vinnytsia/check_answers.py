"""Write data/vinnytsia/voe-answers.csv from the rounds of answers that pass the checks (no network).

    ./.venv/Scripts/python -I -X utf8 scripts/import/vinnytsia/check_answers.py

Reads from data/vinnytsia/: voe-answers-live.csv (copy of the answers that are live) and copies of the
lookup script's files: voe-results-1.csv, -2.csv, -3.csv and so on without a gap, and voe-names.csv with VOE's names for
rounds 1 and 2 (the later ones hold their own). Names: names_check.py; which round counts: rounds.py. A live answer keeps
its own підчерга, since two were completed by hand. Streets VOE writes in another way: name_pairs.py.
Also writes voe-refused.csv (VOE answered for another address) and voe-held.csv (doubtful, to be asked again).
"""
import csv
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))  # -I leaves the import root off the path

from vinnytsia.names_check import PAIRS, address, check, read_names  # noqa: E402
from vinnytsia.rounds import join  # noqa: E402

IN = ROOT / "data" / "vinnytsia"


def read(name):
    with (IN / name).open(encoding="utf-8-sig", newline="") as lines:
        return list(csv.DictReader(lines))


def write(name, columns, rows):
    with (IN / name).open("w", encoding="utf-8", newline="") as out:
        writer = csv.writer(out, lineterminator="\n")
        writer.writerow(columns)
        writer.writerows(rows)


def check_own_names(rows):
    """The rounds since the script saves VOE's names next to each answer."""
    return check(rows, read_names([r for r in rows if r["street_label"] and r["house_label"]]), PAIRS)


def own_rounds():
    """Round 3 on, for as many files as there are: {name: (passed, refused)}."""
    found, number = {}, 3
    while (IN / f"voe-results-{number}.csv").exists():
        found[f"round {number}"] = check_own_names(read(f"voe-results-{number}.csv"))
        number += 1
    return found


def main():
    names = read_names(read("voe-names.csv"))
    live = [r for r in read("voe-answers-live.csv") if r["queue"].strip()]
    known = {address(r) for r in live}
    checked = {"live": check(live, names, PAIRS),
               "round 1": check(read("voe-results-1.csv"), names, PAIRS),
               "round 2": check(read("voe-results-2.csv"), names, PAIRS),
               **own_rounds()}
    joined = join(*(passed for passed, _ in checked.values()))
    columns = list(live[0])
    write("voe-answers.csv", columns, [[r[c] for c in columns] for r in joined.kept.values()])
    write("voe-held.csv", ["live", "street", "house", "queue", "reason"],
          [["live" if a in known else "new", *a[1:], row["queue"], why] for a, (row, why) in joined.held.items()])
    write("voe-refused.csv", ["source", "street", "house", "queue", "reason", "voe_street", "voe_house"],
          [[source, r.row["street"], r.row["house"], r.row["queue"], r.reason,
            (r.names or {}).get("street_label", ""), (r.names or {}).get("house_label", "")]
           for source, (_, refused) in checked.items() for r in refused])
    for source, (passed, refused) in checked.items():
        print(f"{source}: {len(passed)} pass, {len(refused)} refused {dict(Counter(r.reason for r in refused))}")
    print(f"kept {len(joined.kept)} ({len(known & set(joined.kept))} live), held {len(joined.held)} "
          f"({len(known & set(joined.held))} live) {dict(Counter(why for _, why in joined.held.values()))}")


if __name__ == "__main__":
    main()
