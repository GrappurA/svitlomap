"""Fill what the live Lviv rows lack compared with the seed: house positions and search words.

    ./.venv/Scripts/python -I -X utf8 scripts/import/addresses/export_live_gaps.py

Reads data/lviv-live-2026-12-22/live-{streets,houses}.json (`wrangler d1 execute --json`, the live
rows) and data/seed/addresses.sql. Writes data/seed/lviv-positions/lviv_update.sql and its
rollback (citylist/update.py). Stops if the two differ in anything else.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))

from citylist.update import TABLES, database, export, rows  # noqa: E402
from common.sql import insert_statements  # noqa: E402

LIVE = ROOT / "data" / "lviv-live-2026-12-22"


def live_seed():
    """The saved live rows as seed text."""
    text = []
    for table, (columns, _) in TABLES.items():
        found = json.loads((LIVE / f"live-{table}.json").read_text(encoding="utf-8"))
        text += insert_statements(
            table, columns, [tuple(row[c] for c in columns) for row in found[0]["results"]])
    return "".join(text)


def only_gaps(old, new):
    """Raise unless new is old plus positions where there were none and more search words."""
    for table, (columns, _) in TABLES.items():
        before, after = rows(old, "lviv", table), rows(new, "lviv", table)
        if before.keys() != after.keys():
            raise ValueError(f"{table}: rows added or removed")
        for key, row in before.items():
            a, b = dict(zip(columns, row)), dict(zip(columns, after[key]))
            if table == "houses" and a["lat"] is None and a["lon"] is None:
                a["lat"], a["lon"] = b["lat"], b["lon"]
            if table == "streets" and set(a["search"].split()) <= set(b["search"].split()):
                a["search"] = b["search"]
            if a != b:
                raise ValueError(f"{table} {key}: more than a gap: {row} -> {after[key]}")


def main():
    schema = (ROOT / "apps" / "worker" / "schema.sql").read_text(encoding="utf-8")
    loaded = live_seed()
    built = (ROOT / "data" / "seed" / "addresses.sql").read_text(encoding="utf-8")
    only_gaps(database(schema, loaded), database(schema, built))
    out = ROOT / "data" / "seed" / "lviv-positions"
    out.mkdir(exist_ok=True)
    export("lviv", schema, loaded, built,
           ("-- Lviv as live on 2026-12-22 -> with the missing positions and search words "
            "(docs/lviv-positions-plan.md).\n",
            "-- Takes lviv_update.sql back out.\n"), out)


if __name__ == "__main__":
    main()
