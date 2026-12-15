"""Zone import: OSM roads + matched buildings -> coloured blocks and their borders.

Run from the project root, after the address import:
    ./.venv/Scripts/python -I -X utf8 scripts/import/zones/run.py
Reads data/roads.json (Overpass `out geom`), data/villages and data/out/buildings.geojson,
writes data/out/zones.geojson.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))  # -I leaves the import root off the path

from shapely.geometry import Polygon  # noqa: E402

from common.villages import load_villages  # noqa: E402
from zones.absorb import absorb  # noqa: E402
from zones.assign import block_totals  # noqa: E402
from zones.borders import border_lines  # noqa: E402
from zones.network import city_blocks, road_lines  # noqa: E402
from zones.output import area_features, border_features  # noqa: E402
from zones.projection import Projection  # noqa: E402
from zones.shares import THRESHOLD, winner  # noqa: E402
from zones.split import REACH_M, split_blocks  # noqa: E402
from zones.village import village_lines, zone_features  # noqa: E402

DATA = ROOT / "data"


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
        if not polygon.is_empty:
            out.append((polygon, subqueues))
    return out


def main():
    projection = Projection()
    blocks = city_blocks(road_lines(read_json(DATA / "roads.json")["elements"], projection))
    features = read_json(DATA / "out" / "buildings.geojson")["features"]
    villages = load_villages(DATA)
    village_ids = [{e["id"] for e in data["buildings"]} for _, data in villages]
    in_village = set().union(*village_ids)
    buildings = matched_buildings([f for f in features if f["id"] not in in_village], projection)
    totals, outside = block_totals(blocks, buildings)
    won = [winner(t) for t in totals]
    labels = absorb(blocks, totals, won)

    pieces, piece_labels, split = split_blocks(blocks, totals, labels, buildings)

    areas = area_features(pieces, piece_labels, projection)
    borders = border_features(border_lines(pieces, piece_labels), projection)
    everything = areas + borders
    for (village, data), ids in zip(villages, village_ids):
        houses = matched_buildings([f for f in features if f["id"] in ids], projection)
        added, left = zone_features(village_lines(data, projection), houses, projection)
        everything += added
        print(f"{village.name}: {len(added)} features, {left} buildings outside every block")
    path = DATA / "out" / "zones.geojson"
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
    main()
