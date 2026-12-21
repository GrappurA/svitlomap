"""Write data/seed/vinnytsia_added.sql: what the new Вінниця seed adds to the loaded one.

Run from the project root after run.py, with a copy of the seed that is live (no network):
    ./.venv/Scripts/python -I -X utf8 scripts/import/vinnytsia/export_added.py <old vinnytsia_addresses.sql>
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))  # -I leaves the import root off the path

from vinnytsia.added import added_sql  # noqa: E402

SEED = ROOT / "data" / "seed"


def main(argv):
    if len(argv) != 1:
        raise SystemExit("give the path of the loaded seed")
    new = (SEED / "vinnytsia_addresses.sql").read_text(encoding="utf-8")
    sql, counts = added_sql(Path(argv[0]).read_text(encoding="utf-8"), new)
    (SEED / "vinnytsia_added.sql").write_text(sql, encoding="utf-8")
    print("wrote data/seed/vinnytsia_added.sql: "
          + ", ".join(f"{n} {table}" for table, n in counts.items()))


if __name__ == "__main__":
    main(sys.argv[1:])
