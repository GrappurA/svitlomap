"""Download the villages' boundary, buildings, roads and places into data/villages/<slug>.json.

Run from the project root (needs a network):
    ./.venv/Scripts/python -I -X utf8 scripts/import/villages/fetch.py [--overture 2026-11-18.0]
Uses the OpenStreetMap API in small boxes, with a pause between them, and Overture's public
places files. A file is only replaced once everything for that village has arrived.
"""
import json
import sys
import time
import urllib.request
from pathlib import Path

IMPORT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(IMPORT_ROOT))  # -I leaves it off the path

from common.villages import VILLAGES, box_of, village_path  # noqa: E402
from villages.osm_map import boundary_rings, merge_answers, split_layers, tiles  # noqa: E402

DATA = IMPORT_ROOT.parents[1] / "data"
API = "https://api.openstreetmap.org/api/0.6"
OVERTURE = "s3://overturemaps-us-west-2/release/{}/theme=places/type=place/*"
RELEASE = "2026-11-18.0"   # the release the Lviv places come from
STEP = 0.012               # degrees: a box of village stays far below the API's 50,000 nodes
MARGIN = 0.004             # roads a little past the boundary
PAUSE_S = 1


def get_elements(path):
    request = urllib.request.Request(API + path, headers={"User-Agent": "python-osm-import/1.0"})
    with urllib.request.urlopen(request, timeout=90) as answer:
        return json.load(answer)["elements"]


def fetch_osm(village):
    boundary = boundary_rings(get_elements(f"/relation/{village.relation}/full.json"),
                              village.relation)
    west, south, east, north = box_of(boundary)
    answers = []
    boxes = tiles((west - MARGIN, south - MARGIN, east + MARGIN, north + MARGIN), STEP)
    for number, box in enumerate(boxes, 1):
        time.sleep(PAUSE_S)
        answers.append(get_elements("/map.json?bbox=" + ",".join(f"{v:.6f}" for v in box)))
        print(f"  map box {number} of {len(boxes)}: {len(answers[-1])} elements")
    return {"boundary": boundary, **split_layers(merge_answers(answers))}


def fetch_overture(box, release):
    import duckdb  # only installed in .venv

    db = duckdb.connect()
    db.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'")
    cursor = db.execute(
        "SELECT id, names.primary AS name, basic_category AS category, "
        "taxonomy.hierarchy[len(taxonomy.hierarchy)] AS leaf, confidence, operating_status, "
        "bbox.xmin AS lon, bbox.ymin AS lat FROM read_parquet(?) "
        "WHERE bbox.xmin BETWEEN ? AND ? AND bbox.ymin BETWEEN ? AND ? ORDER BY id",
        [OVERTURE.format(release), box[0], box[2], box[1], box[3]])
    names = [column[0] for column in cursor.description]
    return [dict(zip(names, row)) for row in cursor.fetchall()]


def main(argv):
    release = argv[argv.index("--overture") + 1] if "--overture" in argv else RELEASE
    for village in VILLAGES:
        print(village.name)
        data = fetch_osm(village)
        data["overture"] = fetch_overture(box_of(data["boundary"]), release)
        path = village_path(DATA, village)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")),
                        encoding="utf-8")
        counts = ", ".join(f"{key} {len(value)}" for key, value in data.items())
        print(f"  {counts}\n  wrote {path.relative_to(DATA.parent)}")


if __name__ == "__main__":
    main(sys.argv[1:])
