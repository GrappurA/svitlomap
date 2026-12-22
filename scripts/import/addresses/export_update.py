"""The changes between the loaded Lviv seed and the new one, as SQL both ways.

    ./.venv/Scripts/python -I -X utf8 scripts/import/addresses/export_update.py

Reads data/lviv-before-spellings/addresses.sql (what the live database holds: a copy of the seed
taken before run.py) and data/seed/addresses.sql. Writes data/seed/lviv_update.sql and
lviv_update_rollback.sql, after trying both on an SQLite copy (citylist/update.py).
Оброшине's rows are in both seeds under city "lviv", so they only appear if they changed.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))

from citylist.update import export  # noqa: E402


def main():
    seeds = ROOT / "data" / "seed"
    export("lviv", (ROOT / "apps" / "worker" / "schema.sql").read_text(encoding="utf-8"),
           (ROOT / "data" / "lviv-before-spellings" / "addresses.sql").read_text(encoding="utf-8"),
           (seeds / "addresses.sql").read_text(encoding="utf-8"),
           ("-- Lviv as loaded -> with the streets LOE spells differently "
            "(docs/lviv-spellings-result.md).\n",
            "-- Takes lviv_update.sql back out.\n"), seeds)


if __name__ == "__main__":
    main()
