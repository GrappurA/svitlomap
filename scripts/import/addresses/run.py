"""Address and building import: PDF rows + OSM buildings -> D1 seed, building GeoJSON, report.

Run from the project root:
    ./.venv/Scripts/python -I -X utf8 scripts/import/addresses/run.py [--reparse]
No network: LOE's live address lookup is never called; data/loe-saved is only for checking.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))  # -I leaves the import root off the path

from addresses.buildings import address_of, feature, match_building  # noqa: E402
from addresses.catalog import build_catalog  # noqa: E402
from addresses.pdf_rows import load_rows  # noqa: E402
from addresses.report import (  # noqa: E402
    building_agreement, coverage, format_report, live_by_street, pdf_agreement,
)
from addresses.seed import seed_sql  # noqa: E402
from addresses.streets import StreetMatcher, key_of  # noqa: E402
from addresses.town import outside_lviv  # noqa: E402

DATA = ROOT / "data"


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def read_saved(folder):
    """Saved live lookups: (street list, {street id: records}); empty if not there."""
    if not (folder / "streets.json").exists():
        return [], {}
    records = {}
    for path in folder.glob("street-*.json"):
        records[int(path.stem.split("-", 1)[1])] = read_json(path)
    return read_json(folder / "streets.json"), records


def main(argv):
    rows, source = load_rows(DATA / "gpv.pdf", DATA / "gpv_rows.json", "--reparse" in argv)
    print(f"rows: {len(rows)} (from {source})")
    catalog = build_catalog(rows)
    elements = read_json(DATA / "buildings.json")["elements"]

    outside = outside_lviv(elements)
    addresses = {e["id"]: None if e["id"] in outside else address_of(e) for e in elements}
    osm_streets = sorted({a[0] for a in addresses.values() if a})
    loe_names = [name for s in catalog.streets.values() for name in s.names]
    street_of = StreetMatcher(loe_names).match_all(osm_streets)
    for osm_name, key in street_of.items():
        if key:
            catalog.streets[key].osm_words.update(key_of(osm_name)[1])

    matches, features = [], []
    for element in elements:
        address = addresses[element["id"]]
        match = match_building(address, street_of, catalog) if address else None
        if match:
            matches.append(match)
        item = feature(element, match.subqueues if match else [])
        if item:
            features.append(item)

    seed_path = DATA / "seed" / "addresses.sql"
    seed_path.parent.mkdir(parents=True, exist_ok=True)
    seed_path.write_text(seed_sql(catalog.ordered()), encoding="utf-8")
    geojson_path = DATA / "out" / "buildings.geojson"
    geojson_path.parent.mkdir(parents=True, exist_ok=True)
    geojson = {"type": "FeatureCollection", "features": features}
    geojson_path.write_text(
        json.dumps(geojson, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    other_town = sum(
        1 for e in elements
        if not addresses[e["id"]] and (e.get("tags") or {}).get("addr:street")
        and (e.get("tags") or {}).get("addr:housenumber"))
    live = live_by_street(*read_saved(DATA / "loe-saved"))
    agree, differing = building_agreement(matches, live)
    extra = {"buildings": len(elements), "features": len(features), "other_town": other_town}
    print(format_report(catalog, coverage(matches), pdf_agreement(catalog, live), agree,
                        differing, extra))
    print(f"wrote {seed_path.relative_to(ROOT)} and {geojson_path.relative_to(ROOT)}")


if __name__ == "__main__":
    main(sys.argv[1:])
