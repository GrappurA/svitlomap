"""Address and building import: PDF rows + OSM buildings (+ the city address register, if saved
as data/register.csv) + the villages (data/villages) -> D1 seed, building GeoJSON, streets.json,
report. data/seed/villages.sql holds the villages' rows alone, to load beside existing Lviv rows.

Run from the project root:
    ./.venv/Scripts/python -I -X utf8 scripts/import/addresses/run.py [--reparse]
No network: LOE's live address lookup is never called; data/loe-saved is only for checking.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))  # -I leaves the import root off the path

from addresses.buildings import address_of, feature, match_building, ring_of  # noqa: E402
from addresses.catalog import build_catalog  # noqa: E402
from addresses.coords import house_points  # noqa: E402
from addresses.pdf_rows import load_rows  # noqa: E402
from addresses.register import read_register  # noqa: E402
from addresses.register_match import place_points  # noqa: E402
from addresses.report import (  # noqa: E402
    building_agreement, coverage, format_report, live_by_street, pdf_agreement,
)
from addresses.search_file import search_streets  # noqa: E402
from addresses.seed import seed_sql  # noqa: E402
from addresses.streets import StreetMatcher, key_of  # noqa: E402
from addresses.town import outside_lviv  # noqa: E402
from addresses.village import build_villages, village_seed  # noqa: E402
from common.villages import load_villages  # noqa: E402

DATA = ROOT / "data"


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def read_saved(folder):
    """Saved live lookups: (street list, {street id: records}); empty if not there."""
    if not (folder / "streets.json").exists():
        return [], {}
    records = {}
    for path in folder.glob("street-*.json"):
        records[int(path.stem.split("-", 1)[1])] = read_json(path)
    return read_json(folder / "streets.json"), records


def register_matches(register, elements, outside, addresses, street_of, catalog):
    """{building id: [BuildingMatch with subqueues]} from register points on Lviv outlines."""
    if not register:
        return {}
    outlines = [(e["id"], ring) for e in elements
                if e["id"] not in outside and (ring := ring_of(e))]
    addressed = {i for i, a in addresses.items() if a}
    placed = place_points([(lon, lat) for _, _, lon, lat in register], outlines, addressed)
    result = {}
    for building_id, numbers in placed.items():
        found = [match_building(register[n][:2], street_of, catalog) for n in numbers]
        found = [m for m in found if m.reason == "ok" and m.subqueues]
        if found:
            result[building_id] = found
    return result


def main(argv):
    rows, source = load_rows(DATA / "gpv.pdf", DATA / "gpv_rows.json", "--reparse" in argv)
    print(f"rows: {len(rows)} (from {source})")
    catalog = build_catalog(rows)
    villages = build_villages(rows, load_villages(DATA))
    elements = read_json(DATA / "buildings.json")["elements"]

    outside = outside_lviv(elements)
    addresses = {e["id"]: None if e["id"] in outside else address_of(e) for e in elements}
    register = read_register(DATA / "register.csv")
    osm_streets = sorted({a[0] for a in addresses.values() if a} | {r[0] for r in register})
    loe_names = [name for s in catalog.streets.values() for name in s.names]
    street_of = StreetMatcher(loe_names).match_all(osm_streets)
    for osm_name, key in street_of.items():
        if key:
            catalog.streets[key].osm_words.update(key_of(osm_name)[1])

    from_register = register_matches(register, elements, outside, addresses, street_of, catalog)

    matches, features, matched, register_matched = [], [], [], []
    gained = 0
    for element in elements:
        address = addresses[element["id"]]
        match = match_building(address, street_of, catalog) if address else None
        if match:
            matches.append(match)
            matched.append((match, element["id"], ring_of(element)))
        subqueues = match.subqueues if match else []
        if not subqueues and element["id"] in from_register:
            extra = from_register[element["id"]]
            register_matched.extend((m, element["id"], ring_of(element)) for m in extra)
            subqueues = sorted({q for m in extra for q in m.subqueues})
            gained += 1
        item = feature(element, subqueues)
        if item:
            features.append(item)

    seed_path = DATA / "seed" / "addresses.sql"
    seed_path.parent.mkdir(parents=True, exist_ok=True)
    points = house_points(register_matched)  # OSM-tagged buildings win where both place a house
    points.update(house_points(matched))
    inserts, replace = village_seed(villages)
    seed_path.write_text(seed_sql(catalog.ordered(), points) + inserts, encoding="utf-8")
    village_path = DATA / "seed" / "villages.sql"
    village_path.write_text(replace, encoding="utf-8")
    geojson_path = DATA / "out" / "buildings.geojson"
    everything = features + [f for village in villages for f in village.features]
    write_json(geojson_path, {"type": "FeatureCollection", "features": everything})
    streets_path = DATA / "out" / "streets.json"
    write_json(streets_path, search_streets(
        catalog.ordered() + [s for village in villages for s in village.streets]))

    other_town = sum(
        1 for e in elements
        if not addresses[e["id"]] and (e.get("tags") or {}).get("addr:street")
        and (e.get("tags") or {}).get("addr:housenumber"))
    live = live_by_street(*read_saved(DATA / "loe-saved"))
    agree, differing = building_agreement(matches, live)
    extra = {"buildings": len(elements), "features": len(features), "other_town": other_town}
    print(format_report(catalog, coverage(matches), pdf_agreement(catalog, live), agree,
                        differing, extra))
    print(f"houses with coordinates: {len(points)} of {catalog.house_count()}")
    print(f"register: {len(register)} addresses; outlines coloured from it: {gained}")
    for village in villages:
        print(village.summary())
    written = (seed_path, village_path, geojson_path, streets_path)
    print("wrote " + ", ".join(str(p.relative_to(ROOT)) for p in written))


if __name__ == "__main__":
    main(sys.argv[1:])
