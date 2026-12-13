"""Read the two source files and write the seed."""
import json

from common.sql import insert_statements
from places.categories import OVERTURE_CATEGORIES

COLUMNS = ("id", "name", "category", "lat", "lon", "opening_hours", "source")


def read_osm(path):
    with open(path, encoding="utf-8") as file:
        return json.load(file)["elements"]


def read_overture(path):
    import duckdb  # only installed in .venv; tests run without it

    marks = ", ".join("?" * len(OVERTURE_CATEGORIES))
    cursor = duckdb.connect().execute(
        "SELECT id, name, category, hierarchy[len(hierarchy)] AS leaf, confidence, "
        f"operating_status, lon, lat FROM read_parquet(?) WHERE category IN ({marks})",
        [str(path), *OVERTURE_CATEGORIES],
    )
    names = [column[0] for column in cursor.description]
    return [dict(zip(names, row)) for row in cursor.fetchall()]


def write_seed(path, places):
    path.parent.mkdir(parents=True, exist_ok=True)
    rows = [tuple(place[column] for column in COLUMNS) for place in places]
    with open(path, "w", encoding="utf-8", newline="\n") as file:
        file.write("DELETE FROM places;\n")
        file.writelines(insert_statements("places", COLUMNS, rows))
