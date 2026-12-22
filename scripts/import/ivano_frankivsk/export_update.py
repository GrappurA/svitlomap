"""The changes the address form makes to Івано-Франківськ's loaded seed, as SQL both ways.

    ./.venv/Scripts/python -I -X utf8 scripts/import/ivano_frankivsk/export_update.py

Reads data/ivano-frankivsk/before-form/ivano-frankivsk_addresses.sql (what the live database holds)
and data/seed/ivano-frankivsk_addresses.sql. Writes data/seed/ivano-frankivsk_update.sql and
ivano-frankivsk_update_rollback.sql (citylist/update.py).
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))

from citylist.update import export  # noqa: E402

CITY = "ivano-frankivsk"


def main():
    seeds = ROOT / "data" / "seed"
    export(CITY, (ROOT / "apps" / "worker" / "schema.sql").read_text(encoding="utf-8"),
           (ROOT / "data" / CITY / "before-form" / f"{CITY}_addresses.sql").read_text(encoding="utf-8"),
           (seeds / f"{CITY}_addresses.sql").read_text(encoding="utf-8"),
           ("-- Івано-Франківськ as loaded -> with the address form's answers "
            "(docs/frankivsk-form-result.md).\n",
            "-- Takes ivano-frankivsk_update.sql back out.\n"), seeds)


if __name__ == "__main__":
    main()
