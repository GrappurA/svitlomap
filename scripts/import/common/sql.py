"""Write rows as batched INSERT statements small enough for D1."""


def _value(value):
    if value is None:
        return "NULL"
    if isinstance(value, (int, float)):
        return repr(value)
    return "'" + str(value).replace("'", "''") + "'"


def insert_statements(table, columns, rows, batch=200):
    head = f"INSERT INTO {table} ({', '.join(columns)}) VALUES\n"
    for start in range(0, len(rows), batch):
        values = ",\n".join(
            "(" + ", ".join(map(_value, row)) + ")" for row in rows[start:start + batch]
        )
        yield head + values + ";\n"
