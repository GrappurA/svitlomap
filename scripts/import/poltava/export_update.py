"""The changes between the loaded Полтава seed and the new one, as SQL both ways.

    ./.venv/Scripts/python -I -X utf8 scripts/import/poltava/export_update.py

Reads data/poltava/before_addresses.sql (what the live database holds: keep a copy of the seed
before running run.py) and data/seed/poltava_addresses.sql. Writes data/seed/poltava_update.sql and
poltava_update_rollback.sql, after trying both on an SQLite copy.
"""
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))

from common.sql import insert_statements  # noqa: E402

CITY = "poltava"
# table -> (columns, how many of the first ones name a row)
TABLES = {
    "streets": (("id", "name", "type", "search", "city"), 1),
    "houses": (("street_id", "house_key", "subqueue", "house", "lat", "lon", "city"), 3),
}
# rows written per changed row: the table and each of its indexes (houses: key and houses_strip)
WRITES = {"streets": 1, "houses": 3}


def database(seed):
    db = sqlite3.connect(":memory:")
    schema = (ROOT / "apps" / "worker" / "schema.sql").read_text(encoding="utf-8")
    db.executescript(schema)
    db.executescript(seed)
    return db


def rows(db, table):
    columns, keys = TABLES[table]
    found = db.execute(f"SELECT {', '.join(columns)} FROM {table} WHERE city = ?", (CITY,))
    return {row[:keys]: row for row in found}


def _literal(value):
    return str(value) if isinstance(value, (int, float)) else "'" + value.replace("'", "''") + "'"


def changes(old, new):
    """(SQL text turning database old into new, {table: (removed, added)}). A changed row is both."""
    text, counts = [], {}
    for table, (columns, keys) in TABLES.items():
        before, after = rows(old, table), rows(new, table)
        removed = sorted(k for k in before if before[k] != after.get(k))
        added = sorted(k for k in after if after[k] != before.get(k))
        for key in removed:
            where = " AND ".join(f"{c} = {_literal(v)}" for c, v in zip(columns[:keys], key))
            text.append(f"DELETE FROM {table} WHERE city = '{CITY}' AND {where};\n")
        text += insert_statements(table, columns, [after[k] for k in added])
        counts[table] = len(removed), len(added)
    return "".join(text), counts


def main():
    seeds = ROOT / "data" / "seed"
    loaded = (ROOT / "data" / CITY / "before_addresses.sql").read_text(encoding="utf-8")
    built = (seeds / f"{CITY}_addresses.sql").read_text(encoding="utf-8")
    old, new = database(loaded), database(built)
    update, counts = changes(old, new)
    rollback, _ = changes(new, old)
    for start, script, goal in ((loaded, update, new), (built, rollback, old)):
        db = database(start)
        db.executescript(script)
        assert all(rows(db, t) == rows(goal, t) for t in TABLES), "the SQL does not reach its goal"
    heads = ("-- Полтава as loaded -> with the address form's answers (docs/poltava-form-plan.md).\n",
             "-- Takes poltava_update.sql back out.\n")
    for name, head, script in zip(("update", "update_rollback"), heads, (update, rollback)):
        (seeds / f"{CITY}_{name}.sql").write_bytes((head + script).encode("utf-8"))
    for table, (removed, added) in counts.items():
        print(f"{table}: {removed} rows out, {added} rows in")
    print("writes, about:", sum((r + a) * WRITES[t] for t, (r, a) in counts.items()))


if __name__ == "__main__":
    main()
