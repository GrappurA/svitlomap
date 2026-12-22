"""Fetch Полтава's OSM files from Overpass into data/poltava/, one small request at a time.

    ./.venv/Scripts/python -I -X utf8 scripts/import/poltava/fetch_osm.py [name …]

A file already there is kept. Buildings and roads come in tiles (tiles/<name>_<row>_<column>.json) and
are merged without doubles; a broken run goes on where it stopped. An answer counts only when it is
JSON without `remark` (Overpass reports a timeout that way, with status 200).
"""
import json
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))

from poltava.config import BOX, SETTLEMENTS  # noqa: E402

OUT = ROOT / "data" / "poltava"
SERVERS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"]
AGENT = "python-osm-import/1.0"
WAITS = [15, 30, 60, 90, 120, 180, 240] + [300] * 30
HIGHWAYS = ("motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|pedestrian|"
            "service|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link")
# name -> (tiles per side, query; {{box}} is the box)
QUERIES = {
    "osm-placenames": (1, '(node["place"]{{box}};way["place"]{{box}};relation["place"]{{box}};);out tags center;'),
    "osm-admin": (1, f'relation(id:{",".join(map(str, sorted(SETTLEMENTS.values())))});out geom;'),
    "osm-addrnodes": (1, '(node["addr:housenumber"]{{box}};);out;'),
    "osm-places": (1, '(nwr["amenity"~"^(cafe|restaurant|fast_food|bar|pub|library)$"]{{box}};);out tags center;'),
    "osm-roads": (2, f'(way["highway"~"^({HIGHWAYS})$"]{{{{box}}}};way["railway"="rail"]{{{{box}}}};);out geom;'),
    "osm-buildings": (4, 'way["building"]{{box}};out geom tags;'),
}


def read(path):
    try:
        answer = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    return None if "remark" in answer or "elements" not in answer else answer


def ask(query, path):
    asked = path.with_suffix(".txt")
    asked.write_text("[out:json][timeout:120];" + query, encoding="utf-8")
    for turn, wait in enumerate(WAITS):
        subprocess.run(["curl", "-s", "-m", "170", "-A", AGENT, "--data-urlencode", f"data@{asked}",
                        SERVERS[turn % 3 == 2], "-o", str(path)])
        if (answer := read(path)) is not None:
            asked.unlink()
            print(f"{path.name}: {len(answer['elements'])}", flush=True)
            time.sleep(5)
            return answer
        time.sleep(wait)
    raise SystemExit(f"{path.name}: no answer")


def tiles(side):
    west, south, east, north = BOX
    for row in range(side):
        for column in range(side):
            yield row, column, "({:.5f},{:.5f},{:.5f},{:.5f})".format(
                south + (north - south) * row / side, west + (east - west) * column / side,
                south + (north - south) * (row + 1) / side, west + (east - west) * (column + 1) / side)


def main():
    (OUT / "tiles").mkdir(exist_ok=True)
    for name in sys.argv[1:] or QUERIES:
        if read(OUT / f"{name}.json"):
            continue
        side, query = QUERIES[name]
        merged = {}
        for row, column, box in tiles(side):
            path = OUT / "tiles" / f"{name}_{row}_{column}.json"
            for element in (read(path) or ask(query.replace("{{box}}", box), path))["elements"]:
                merged[element["type"], element["id"]] = element
        elements = [merged[key] for key in sorted(merged)]
        (OUT / f"{name}.json").write_text(json.dumps({"elements": elements}, ensure_ascii=False), encoding="utf-8")
        print(f"== {name}: {len(elements)}", flush=True)


if __name__ == "__main__":
    main()
