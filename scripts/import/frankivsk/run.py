"""Івано-Франківськ address import, first step: PDFs + OSM -> coloured buildings and coverage.

Run from the project root, after frankivsk/fetch.py (no network):
    ./.venv/Scripts/python -I -X utf8 scripts/import/frankivsk/run.py [--reparse]
Writes data/out/frankivsk/buildings.geojson and prints the coverage report. No seed and no
streets.json yet: the app does not know the city.
"""
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))  # -I leaves the import root off the path

from addresses.buildings import feature, ring_of  # noqa: E402
from addresses.catalog import build_catalog  # noqa: E402
from addresses.report import percent  # noqa: E402
from common.geo import centroid  # noqa: E402
from frankivsk.area import inside  # noqa: E402
from frankivsk.houses import house_keys, subqueues_of  # noqa: E402
from frankivsk.pdf_rows import load_rows  # noqa: E402
from frankivsk.street_match import city_name, match_streets, old_names  # noqa: E402
from vinnytsia.city import address_of  # noqa: E402

CITY = "Івано-Франківськ"
IN = ROOT / "data" / "frankivsk"
OUT = ROOT / "data" / "out" / "frankivsk"


def city_catalog(rows):
    return build_catalog([[q, town, city_name(street), houses]
                          for q, town, street, houses in rows if town == CITY], CITY)


def in_city(elements, boundary):
    """[(element, its address or None)] of the outlines whose centre is in the city."""
    found = []
    for element in elements:
        ring = ring_of(element)
        if ring and inside(boundary, *centroid(ring)):
            found.append((element, address_of(element)))
    return found


def city_roads(roads, boundary):
    return [r for r in roads if any(inside(boundary, p["lon"], p["lat"]) for p in r["geometry"])]


def colour(buildings, street_of, catalog):
    """(features, Counter of outcomes, {reason: Counter of streets})."""
    features, totals, missed = [], Counter(), {}
    for element, address in buildings:
        subqueues = []
        if address:
            streets = [catalog.streets[k] for k in street_of[address[0]]]
            subqueues, reason = subqueues_of(house_keys(address[1]), streets)
            if subqueues:
                totals["one" if len(subqueues) == 1 else "several"] += 1
            else:
                totals[reason] += 1
                missed.setdefault(reason, Counter())[address[0]] += 1
        features.append(feature(element, subqueues))
    return features, totals, missed


def main(argv):
    osm = json.loads((IN / "osm.json").read_text(encoding="utf-8"))
    rows = load_rows(IN / "gpv", IN / "gpv_rows.json", "--reparse" in argv)
    catalog = city_catalog(rows)
    buildings = in_city(osm["buildings"], osm["boundary"])
    roads = city_roads(osm["roads"], osm["boundary"])
    names = {address[0] for _, address in buildings if address}
    street_of = match_streets(
        names, [n for s in catalog.streets.values() for n in s.names], old_names(roads),
        {r["tags"]["name"].strip() for r in roads if r["tags"].get("name")})
    features, totals, missed = colour(buildings, street_of, catalog)

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "buildings.geojson").write_text(json.dumps(
        {"type": "FeatureCollection", "features": features},
        ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    addressed = sum(totals.values())
    print(f"PDF: {len(catalog.streets)} streets, {catalog.house_count()} houses")
    print(f"OSM: {len(buildings)} outlines in the city, {addressed} with street and number")
    coloured = totals["one"] + totals["several"]
    print(f"coloured: {coloured} ({percent(coloured, addressed)} of addressed, "
          f"{percent(coloured, len(buildings))} of all outlines)")
    for key in ("one", "several", "street", "house", "number"):
        print(f"  {key}: {totals[key]} ({percent(totals[key], addressed)})")
    for reason, streets in missed.items():
        print(f"{reason}: " + ", ".join(f"{n} {c}" for n, c in streets.most_common(25)))


if __name__ == "__main__":
    main(sys.argv[1:])
