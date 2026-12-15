"""Read the source files; write the seed and places.json."""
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


def read_buildings(path):
    """Features of data/out/buildings.geojson, written by the address import."""
    if not path.exists():
        raise SystemExit(f"{path} is missing: run scripts/import/addresses/run.py first")
    with open(path, encoding="utf-8") as file:
        return json.load(file)["features"]


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as file:
        json.dump(value, file, ensure_ascii=False, separators=(",", ":"))


def write_seed(path, places, clear="DELETE FROM places;\n"):
    path.parent.mkdir(parents=True, exist_ok=True)
    rows = [tuple(place[column] for column in COLUMNS) for place in places]
    with open(path, "w", encoding="utf-8", newline="\n") as file:
        file.write(clear)
        file.writelines(insert_statements("places", COLUMNS, rows))
