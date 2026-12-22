"""The changes between a city's loaded seed and its new one, as SQL both ways.

Both seeds are tried on SQLite copies before anything is written: the update must turn the loaded
database into the new one and the rollback must turn it back.
"""
import sqlite3

from common.sql import insert_statements

# table -> (columns, how many of the first ones name a row)
TABLES = {
    "streets": (("id", "name", "type", "search", "city"), 1),
    "houses": (("street_id", "house_key", "subqueue", "house", "lat", "lon", "city"), 3),
}
# rows written per changed row: the table and each of its indexes (houses: key and houses_strip)
WRITES = {"streets": 1, "houses": 3}


def database(schema, seed):
    db = sqlite3.connect(":memory:")
    db.executescript(schema)
    db.executescript(seed)
    return db


def rows(db, city, table):
    columns, keys = TABLES[table]
    found = db.execute(f"SELECT {', '.join(columns)} FROM {table} WHERE city = ?", (city,))
    return {row[:keys]: row for row in found}


def _literal(value):
    return str(value) if isinstance(value, (int, float)) else "'" + value.replace("'", "''") + "'"


def changes(city, old, new):
    """(SQL text turning database old into new, {table: (removed, added)}). A changed row is both."""
    text, counts = [], {}
    for table, (columns, keys) in TABLES.items():
        before, after = rows(old, city, table), rows(new, city, table)
        removed = sorted(k for k in before if before[k] != after.get(k))
        added = sorted(k for k in after if after[k] != before.get(k))
        for key in removed:
            where = " AND ".join(f"{c} = {_literal(v)}" for c, v in zip(columns[:keys], key))
            text.append(f"DELETE FROM {table} WHERE city = '{city}' AND {where};\n")
        text += insert_statements(table, columns, [after[k] for k in added])
        counts[table] = len(removed), len(added)
    return "".join(text), counts


def export(city, schema, loaded, built, heads, folder):
    """Write <city>_update.sql and <city>_update_rollback.sql into folder and print the counts.

    loaded, built: seed texts; heads: the first lines of the two files."""
    old, new = database(schema, loaded), database(schema, built)
    update, counts = changes(city, old, new)
    rollback, _ = changes(city, new, old)
    for start, script, goal in ((loaded, update, new), (built, rollback, old)):
        db = database(schema, start)
        db.executescript(script)
        assert all(rows(db, city, t) == rows(goal, city, t) for t in TABLES), "the SQL misses its goal"
    for name, head, script in zip(("update", "update_rollback"), heads, (update, rollback)):
        (folder / f"{city}_{name}.sql").write_bytes((head + script).encode("utf-8"))
    for table, (removed, added) in counts.items():
        print(f"{table}: {removed} rows out, {added} rows in")
    print("writes, about:", sum((r + a) * WRITES[t] for t, (r, a) in counts.items()))
