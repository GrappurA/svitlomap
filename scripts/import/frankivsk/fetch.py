"""Download Івано-Франківськ's OSM data and the power company's 12 address PDFs.

Run from the project root (needs a network):
    ./.venv/Scripts/python -I -X utf8 scripts/import/frankivsk/fetch.py
Writes data/frankivsk/osm.json (boundary, buildings, roads, places) and data/frankivsk/gpv/1.1.pdf
to 6.2.pdf. The OpenStreetMap API is read in small boxes, one at a time with a pause; answered
boxes are kept in data/frankivsk/boxes/, so a stopped run goes on where it was. Delete that
folder to get fresh OSM data.
"""
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

IMPORT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(IMPORT_ROOT))  # -I leaves it off the path

from common.villages import box_of  # noqa: E402
from frankivsk.area import RELATION, rings_by_role  # noqa: E402
from villages.fetch import MARGIN, PAUSE_S, STEP, get_elements  # noqa: E402
from villages.osm_map import merge_answers, split_layers, tiles  # noqa: E402

OUT = IMPORT_ROOT.parents[1] / "data" / "frankivsk"
SITE = "https://oe.if.ua"
PAGE = SITE + "/uk/sections/5e9f1c5fdb9c42704449b999"
PDF_LINK = re.compile(r'href="(/uploads/question_document/document/[0-9a-f]+/([1-6]\.[12])\.pdf)"')


def get(url):
    request = urllib.request.Request(url, headers={"User-Agent": "python-gpv-import/1.0"})
    with urllib.request.urlopen(request, timeout=90) as answer:
        return answer.read()


def fetch_pdfs():
    links = {name: path for path, name in PDF_LINK.findall(get(PAGE).decode("utf-8"))}
    if len(links) != 12:
        raise SystemExit(f"expected 12 subqueue PDFs on {PAGE}, found {sorted(links)}")
    (OUT / "gpv").mkdir(parents=True, exist_ok=True)
    for name, path in sorted(links.items()):
        (OUT / "gpv" / f"{name}.pdf").write_bytes(get(SITE + path))
    print("12 PDFs saved")


def read_box(box):
    path = OUT / "boxes" / ("_".join(f"{v:.6f}" for v in box) + ".json")
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    time.sleep(PAUSE_S)
    elements = get_elements("/map.json?bbox=" + ",".join(f"{v:.6f}" for v in box))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(elements, ensure_ascii=False), encoding="utf-8")
    return elements


def fetch_osm():
    boundary = rings_by_role(get_elements(f"/relation/{RELATION}/full.json"))
    west, south, east, north = box_of(boundary["outer"])
    boxes = tiles((west - MARGIN, south - MARGIN, east + MARGIN, north + MARGIN), STEP)
    answers = []
    for number, box in enumerate(boxes, 1):
        answers.append(read_box(box))
        print(f"  map box {number} of {len(boxes)}: {len(answers[-1])} elements", flush=True)
    data = {"boundary": boundary, **split_layers(merge_answers(answers))}
    (OUT / "osm.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")),
                                  encoding="utf-8")
    print(", ".join(f"{key} {len(value)}" for key, value in data.items()))


if __name__ == "__main__":
    fetch_pdfs()
    fetch_osm()
