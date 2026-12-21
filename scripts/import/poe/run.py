"""Полтаваобленерго's PDF -> data/poltava/list.json and list-unread.json.

    .venv/Scripts/python.exe scripts/import/poe/run.py
"""
import json
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from poe import conflicts  # noqa: E402
from poe.build import Builder  # noqa: E402
from poe.pdf_cells import read_cells  # noqa: E402
from poe.sections import rows  # noqa: E402

DATA = Path(__file__).resolve().parents[3] / "data" / "poltava"
SOURCE = "https://www.poe.pl.ua/wp-content/uploads/2026/12/HPV_26_27-hruden-onovlenyj-.sajt.pdf"
SUBQUEUES = [f"{queue}.{half}" for queue in range(1, 7) for half in (1, 2)]


def build(cells):
    found, seen = rows(cells)
    if seen != SUBQUEUES:
        raise SystemExit(f"підчерга headings are not 1.1..6.2 in order: {seen}")
    builder = Builder()
    for row in found:
        builder.add_row(row)
    spellings = builder.finish()
    houses, ranges = list(builder.houses.values()), list(builder.ranges.values())
    whole = list(builder.whole.values())
    result = {
        "source": SOURCE, "edition": "2026-12-09", "valid": ["2026-10-01", "2027-04-01"],
        "note": "sides of a range are unknown: the document does not say if it is one side or both",
        "houses": houses, "ranges": ranges, "whole_streets": whole,
        "whole_settlements": list(builder.settlements.values()),
        "conflicts": {
            "whole_streets": conflicts.whole_streets(whole, spellings),
            "whole_against_houses": conflicts.whole_against_houses(whole, houses + ranges, spellings),
            "houses": conflicts.houses(houses, spellings)}}
    return result, builder.unread


def summary(result, unread):
    parts = {"houses": result["houses"], "ranges": result["ranges"],
             "whole": result["whole_streets"], "settlements": result["whole_settlements"]}
    counts = {name: Counter(i["subqueue"] for i in items) for name, items in parts.items()}
    counts["unread"] = Counter(i["subqueue"] for i in unread)
    for kind, items in result["conflicts"].items():
        counts["conflict " + kind] = Counter(
            q for i in items for q in {*i["subqueues"], *i.get("houses_under", [])})
    for name, count in counts.items():
        print(f"{name:32}", sum(count.values()), {q: count[q] for q in SUBQUEUES if count[q]})
    for kind, items in result["conflicts"].items():
        print("conflicts,", kind, len(items))


def write(name, value):
    text = json.dumps(value, ensure_ascii=False, indent=1)
    (DATA / name).write_bytes((text + "\n").encode("utf-8"))


def main():
    result, unread = build(read_cells(DATA / "list.pdf"))
    write("list.json", result)
    write("list-unread.json", unread)
    summary(result, unread)


if __name__ == "__main__":
    main()
