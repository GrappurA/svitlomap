"""Zone import: OSM roads + matched buildings -> coloured blocks and their borders.

Run from the project root, after the address import:
    ./.venv/Scripts/python -I -X utf8 scripts/import/zones/run.py [--city <id>]
Lviv (default): reads data/roads.json (Overpass `out geom`), data/villages and
data/out/buildings.geojson, writes data/out/zones.geojson.
--city <id> (common/cities.py): reads data/<id>/osm-roads.json and data/out/<id>/buildings.geojson
(no villages), writes data/out/<id>/zones.geojson.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))  # -I leaves the import root off the path

from shapely.geometry import Polygon  # noqa: E402

from common.cities import CITIES as OTHER_CITIES  # noqa: E402
from common.villages import load_villages  # noqa: E402
from zones.absorb import absorb, drop_far  # noqa: E402
from zones.assign import block_totals  # noqa: E402
from zones.borders import border_lines  # noqa: E402
from zones.network import city_blocks, road_lines, zone_roads  # noqa: E402
from zones.output import area_features, border_features  # noqa: E402
from zones.projection import Projection  # noqa: E402
from zones.shares import THRESHOLD, winner  # noqa: E402
from zones.split import REACH_M, split_blocks  # noqa: E402
from zones.village import village_lines, zone_features  # noqa: E402

DATA = ROOT / "data"
# city -> (roads, buildings and zones folder, projection centre, with villages)
CITIES = {
    "lviv": (DATA / "roads.json", DATA / "out", (24.03, 49.84), True),
    **{name: (DATA / name / "osm-roads.json", DATA / "out" / name, city.centre, False)
       for name, city in OTHER_CITIES.items()},
}


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def matched_buildings(features, projection):
    """[(projected polygon, subqueues)] for buildings with subqueues."""
    out = []
    for feature in features:
        subqueues = feature["properties"].get("q")
        geometry = feature["geometry"]
        if not subqueues or geometry["type"] != "Polygon":
            continue
        rings = [[projection.forward(lon, lat) for lon, lat in ring]
                 for ring in geometry["coordinates"]]
        polygon = Polygon(rings[0], rings[1:])
        if not polygon.is_valid:
            polygon = polygon.buffer(0)
            if polygon.geom_type == "MultiPolygon":  # a self-crossing outline: keep its bulk
                polygon = max(polygon.geoms, key=lambda part: part.area)
        if not polygon.is_empty:
            out.append((polygon, subqueues))
    return out


def city_of(argv):
    city = argv[argv.index("--city") + 1] if "--city" in argv else "lviv"
    if city not in CITIES:
        raise SystemExit(f"unknown city {city}: one of {', '.join(CITIES)}")
    return city


def main(argv):
    city = city_of(argv)
    roads, out, centre, with_villages = CITIES[city]
    projection = Projection(*centre)
    blocks = city_blocks(road_lines(zone_roads(read_json(roads)["elements"]), projection))
    features = read_json(out / "buildings.geojson")["features"]
    villages = load_villages(DATA) if with_villages else []
    village_ids = [{e["id"] for e in data["buildings"]} for _, data in villages]
    in_village = set().union(set(), *village_ids)
    buildings = matched_buildings([f for f in features if f["id"] not in in_village], projection)
    totals, outside = block_totals(blocks, buildings)
    won = [winner(t) for t in totals]
    reach = OTHER_CITIES[city].fill_reach if city in OTHER_CITIES else None
    labels = drop_far(blocks, won, absorb(blocks, totals, won),
                      [polygon for polygon, _ in buildings], reach)

    pieces, piece_labels, split = split_blocks(blocks, totals, labels, buildings)

    areas = area_features(pieces, piece_labels, projection)
    borders = border_features(border_lines(pieces, piece_labels), projection)
    everything = areas + borders
    for (village, data), ids in zip(villages, village_ids):
        houses = matched_buildings([f for f in features if f["id"] in ids], projection)
        added, left = zone_features(village_lines(data, projection), houses, projection)
        everything += added
        print(f"{village.name}: {len(added)} features, {left} buildings outside every block")
    path = out / "zones.geojson"
    path.write_text(json.dumps({"type": "FeatureCollection", "features": everything},
                               ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    with_buildings = sum(1 for t in totals if t)
    coloured = sum(1 for label in won if label)
    uncoloured = with_buildings - coloured
    print(f"blocks: {len(blocks)}, with matched buildings: {with_buildings}, "
          f"coloured: {coloured}, uncoloured: {uncoloured} "
          f"({uncoloured / max(with_buildings, 1):.1%} at {THRESHOLD:.0%})")
    print(f"small or thin empty blocks filled: {sum(a != b for a, b in zip(won, labels))}")
    print(f"blocks split into ground within {REACH_M} m of houses: {split}")
    print(f"matched buildings: {len(buildings)}, outside every block: {outside}")
    print(f"features: {len(areas)} areas, {len(borders)} borders")
    print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size / 1024:.0f} KiB)")


if __name__ == "__main__":
    main(sys.argv[1:])
