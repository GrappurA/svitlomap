"""Read HOE's household list into list.json and report.json.

    cd scripts/import
    ../../.venv/Scripts/python.exe -m hoe.run
"""
import json
from collections import Counter
from pathlib import Path

from hoe import pdf_rows, report, xlsx_rows
from hoe.check import differences
from hoe.entries import read_entries

DATA = Path(__file__).resolve().parents[3] / "data" / "khmelnytskyi"


def _write(name, value):
    (DATA / name).write_text(json.dumps(value, ensure_ascii=False, indent=1), encoding="utf-8")


def main():
    rows = pdf_rows.read_rows(DATA / "hoe-households.pdf")
    entries = read_entries(rows)
    found = {"conflicts": report.conflicts(entries), "odd_numbers": report.odd_numbers(entries),
             "not_houses": report.not_houses(entries)}
    workbook = DATA / "hoe-households.xlsx"
    if workbook.exists():
        found["xlsx_differences"] = differences(rows, xlsx_rows.read_rows(workbook))
    _write("list.json", entries)
    _write("report.json", found)
    print(f"rows {len(rows)}, entries {len(entries)}")
    print({name: len(value) for name, value in found.items()})
    print("per підчерга", sorted(Counter(e["subqueue"] for e in entries).items()))


if __name__ == "__main__":
    main()
