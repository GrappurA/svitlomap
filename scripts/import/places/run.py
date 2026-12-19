"""Build data/seed/places.sql and data/out/places.json, the villages' places included
(data/seed/village_places.sql holds those alone). Run from the project root,
after the address import (it writes the buildings used for subqueues):

./.venv/Scripts/python -I -X utf8 scripts/import/places/run.py [--city vinnytsia]

--city vinnytsia: reads data/vinnytsia/osm-places.json, data/vinnytsia/overture.parquet (if
there) and data/out/vinnytsia/buildings.geojson; writes data/seed/vinnytsia_places.sql (which
first deletes the places inside the Вінниця box: the table has no city column) and
data/out/vinnytsia/places.json. No villages.
"""
import sys
from collections import Counter
from pathlib import Path

IMPORT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(IMPORT_ROOT))  # -I leaves it off the path

from common.villages import load_villages  # noqa: E402
from places import files, merge, osm, overture  # noqa: E402
from places.locate import BuildingIndex, map_places  # noqa: E402
from places.villages import clear_sql, village_places  # noqa: E402

DATA = IMPORT_ROOT.parents[1] / "data"
VINNYTSIA_BOX = (28.365, 49.185, 28.595, 49.335)  # west, south, east, north: as vinnytsia/area.py


def vinnytsia(argv):
    """Places for Вінниця + Стрижавка."""
    west, south, east, north = VINNYTSIA_BOX
    folder = DATA / "vinnytsia"
    elements = files.read_osm(folder / "osm-places.json")
    osm_places, skipped = osm.parse(elements)
    parquet = folder / "overture.parquet"
    rows = files.read_overture(parquet) if parquet.exists() else []
    overture_places, junk = overture.parse(rows)
    merged, duplicates = merge.merge(osm_places, overture_places)
    merged = [p for p in merged if south <= p["lat"] <= north and west <= p["lon"] <= east]
    clear = (f"DELETE FROM places WHERE lat BETWEEN {south} AND {north} "
             f"AND lon BETWEEN {west} AND {east};\n")
    files.write_seed(DATA / "seed" / "vinnytsia_places.sql", merged, clear)
    index = BuildingIndex(files.read_buildings(DATA / "out" / "vinnytsia" / "buildings.geojson"))
    entries = map_places(merged, index)
    files.write_json(DATA / "out" / "vinnytsia" / "places.json", entries)
    print(f"Overture: {'read ' + parquet.name if rows else 'no file, OSM only'}")
    summary(elements, skipped, osm_places, overture_places, junk, duplicates, merged, entries)


def main(argv):
    if "--city" in argv:
        city = argv[argv.index("--city") + 1]
        if city != "vinnytsia":
            raise SystemExit(f"unknown city {city}: lviv (default) or vinnytsia")
        return vinnytsia(argv)
    elements = files.read_osm(DATA / "osm_places.json")
    osm_places, skipped = osm.parse(elements)
    overture_places, junk = overture.parse(files.read_overture(DATA / "overture.parquet"))
    merged, duplicates = merge.merge(osm_places, overture_places)
    in_villages = []
    villages = load_villages(DATA)
    for village, data in villages:
        found, village_junk = village_places(data)
        in_villages += found
        junk += village_junk
        print(f"{village.name}: {', '.join(p['name'] for p in found)}")
    merged += in_villages
    # Lviv's seed keeps the other cities' places: the table has no city column.
    west, south, east, north = VINNYTSIA_BOX
    files.write_seed(DATA / "seed" / "places.sql", merged,
                     f"DELETE FROM places WHERE NOT (lat BETWEEN {south} AND {north} "
                     f"AND lon BETWEEN {west} AND {east});\n")
    files.write_seed(DATA / "seed" / "village_places.sql", in_villages,
                     clear_sql([data["boundary"] for _, data in villages]))
    index = BuildingIndex(files.read_buildings(DATA / "out" / "buildings.geojson"))
    entries = map_places(merged, index)
    files.write_json(DATA / "out" / "places.json", entries)
    summary(elements, skipped, osm_places, overture_places, junk, duplicates, merged, entries)


def summary(elements, skipped, osm_places, overture_places, junk, duplicates, merged, entries):
    closed = [p["name"] for p in osm_places if p["closed"]]
    print(f"OSM elements: {len(elements)}; skipped: {skipped}; closed: {closed}")
    print(f"Overture kept after filters: {len(overture_places)}; "
          f"junk: {len(junk)}; duplicates: {duplicates}")
    print("\nFiltered as junk (review):")
    for reason, name, place_id in sorted(junk):
        print(f"  [{reason}] {name}  ({place_id})")
    print(f"\nWritten: {len(merged)} places")
    by_pair = Counter((p["source"], p["category"]) for p in merged)
    for source in ("osm", "overture"):
        total = sum(n for (s, _), n in by_pair.items() if s == source)
        parts = ", ".join(f"{c} {n}" for (s, c), n in sorted(by_pair.items()) if s == source)
        print(f"  {source}: {total} ({parts})")
    by_category = Counter(p["category"] for p in merged)
    print("  by category:", dict(sorted(by_category.items())))
    with_hours = sum(1 for p in merged if p["opening_hours"])
    print(f"  with opening hours: {with_hours}")
    located = sum(1 for e in entries if e["subqueues"])
    print(f"  with subqueues: {located} ({located / max(len(entries), 1):.1%})")


if __name__ == "__main__":
    main(sys.argv[1:])
