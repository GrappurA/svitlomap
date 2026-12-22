"""Address and building import: PDF rows + OSM buildings (+ the city address register, if saved
as data/register.csv, and single answers from LOE's site, if in data/loe-answers) + the villages
(data/villages) -> D1 seed, building GeoJSON, streets.json, report. data/seed/villages.sql holds the villages' rows alone, to load beside existing Lviv rows.

Run from the project root:
    ./.venv/Scripts/python -I -X utf8 scripts/import/addresses/run.py [--reparse]
No network: LOE's live address lookup is never called; data/loe-saved is only for checking.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))  # -I leaves the import root off the path

from addresses.aliases import ALIASES  # noqa: E402
from addresses.answers_file import read_answers, with_answer_streets  # noqa: E402
from addresses.buildings import address_of, feature, ring_of  # noqa: E402
from addresses.catalog import build_catalog  # noqa: E402
from addresses.colour import add_only, colour  # noqa: E402
from addresses.overlay import overlay  # noqa: E402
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


def register_places(register, elements, outside, addresses):
    """{building id: [index into register]} for register points on Lviv outlines."""
    if not register:
        return {}
    outlines = [(e["id"], ring) for e in elements
                if e["id"] not in outside and (ring := ring_of(e))]
    addressed = {i for i, a in addresses.items() if a}
    return place_points([(lon, lat) for _, _, lon, lat in register], outlines, addressed)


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
    matcher = StreetMatcher(loe_names)
    plain, street_of = matcher.match_all(osm_streets), matcher.match_all(osm_streets, ALIASES)
    for osm_name, key in street_of.items():
        if key:
            catalog.streets[key].osm_words.update(key_of(osm_name)[1])

    placed = register_places(register, elements, outside, addresses)
    passes = [colour(elements, addresses, placed, register, names, catalog)
              for names in (plain, street_of)]
    coloured = add_only(*passes)
    paired = len(coloured.subqueues)
    answered, kept = overlay(read_answers(DATA / "loe-answers"), coloured,
                             with_answer_streets(street_of), catalog, elements)
    matches, points = coloured.matches, coloured.points
    features = [item for element in elements
                if (item := feature(element, coloured.subqueues.get(element["id"], [])))]

    seed_path = DATA / "seed" / "addresses.sql"
    seed_path.parent.mkdir(parents=True, exist_ok=True)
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
    print(f"street pairs added {paired - len(passes[0].subqueues)} coloured buildings")
    print(f"LOE site answers coloured {len(answered)} buildings; already coloured, left alone: "
          f"{len(kept)}")
    print(f"houses with coordinates: {len(points)} of {catalog.house_count()}")
    print(f"register: {len(register)} addresses; "
          f"outlines coloured from it: {len(coloured.from_register)}")
    for village in villages:
        print(village.summary())
    written = (seed_path, village_path, geojson_path, streets_path)
    print("wrote " + ", ".join(str(p.relative_to(ROOT)) for p in written))


if __name__ == "__main__":
    main(sys.argv[1:])
