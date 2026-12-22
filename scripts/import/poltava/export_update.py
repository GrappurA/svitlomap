"""The changes between the loaded Полтава seed and the new one, as SQL both ways.

    ./.venv/Scripts/python -I -X utf8 scripts/import/poltava/export_update.py

Reads data/poltava/before_addresses.sql (what the live database holds: keep a copy of the seed
before running run.py) and data/seed/poltava_addresses.sql. Writes data/seed/poltava_update.sql and
poltava_update_rollback.sql, after trying both on an SQLite copy (citylist/update.py).
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))

from citylist.update import export  # noqa: E402

CITY = "poltava"


def main():
    seeds = ROOT / "data" / "seed"
    export(CITY, (ROOT / "apps" / "worker" / "schema.sql").read_text(encoding="utf-8"),
           (ROOT / "data" / CITY / "before_addresses.sql").read_text(encoding="utf-8"),
           (seeds / f"{CITY}_addresses.sql").read_text(encoding="utf-8"),
           ("-- Полтава as loaded -> with the address form's answers (docs/poltava-form-plan.md).\n",
            "-- Takes poltava_update.sql back out.\n"), seeds)


if __name__ == "__main__":
    main()
