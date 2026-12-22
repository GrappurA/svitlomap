"""Print the agreement of HOE's non-household list with the household one. Changes nothing.

    cd scripts/import && ../../.venv/Scripts/python.exe -X utf8 -m khmelnytskyi.agreement_report
"""
import json

from hoe import pdf_rows
from hoe.entries import read_entries
from hoe.run import DATA
from khmelnytskyi.agreement import agreement
from khmelnytskyi.rows import house_queues


def main():
    households = house_queues(json.loads((DATA / "list.json").read_text(encoding="utf-8")))
    others = house_queues(read_entries(pdf_rows.read_rows(DATA / "hoe-non-households.pdf")))
    found = agreement(households, others)
    print(found, "houses only in the non-household list:", len(others.keys() - households.keys()))
    for name in ("same", "within"):
        print(f"{name}: {found[name] / found['shared']:.1%}")


if __name__ == "__main__":
    main()
