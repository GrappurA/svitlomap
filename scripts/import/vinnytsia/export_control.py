"""Write the control sample for checking a new source of Вінниця підчерги.

Run from the project root (no network):
    ./.venv/Scripts/python -I -X utf8 scripts/import/vinnytsia/export_control.py
Writes data/vinnytsia/control-addresses.csv (for the source, no answers in it) and
control-expected.csv (the підчерга VOE's PDF gives, for us).
"""
import csv
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))  # -I leaves the import root off the path

from vinnytsia.area import STRYZHAVKA, VINNYTSIA, boundary  # noqa: E402
from vinnytsia.city import street_plans  # noqa: E402
from vinnytsia.colour import town_outlines  # noqa: E402
from vinnytsia.control import candidates, choose  # noqa: E402
from vinnytsia.sites import match_sites  # noqa: E402
from vinnytsia.street_match import OsmStreets  # noqa: E402
from voe.parse import parse  # noqa: E402
from voe.sections import blocks  # noqa: E402

IN = ROOT / "data" / "vinnytsia"
SIZE = 50
COLUMNS = ["address_id", "town", "street", "house", "lat", "lon", "reason", "street_grey"]


def elements_of(name):
    return json.loads((IN / name).read_text(encoding="utf-8"))["elements"]


def write_csv(name, header, rows):
    with open(IN / name, "w", encoding="utf-8-sig", newline="") as file:  # BOM: Excel reads Cyrillic
        writer = csv.writer(file)
        writer.writerow(header)
        writer.writerows(rows)


def main():
    rows = parse(blocks((IN / "voe-gpv.txt").read_text(encoding="utf-8")))
    bounds = elements_of("osm-boundaries.json")
    in_city, _ = town_outlines(elements_of("osm-buildings.json"), boundary(bounds, VINNYTSIA),
                               boundary(bounds, STRYZHAVKA))
    tags = [(e["id"], e.get("tags") or {}) for e, _, _ in in_city]
    names = {t.get("addr:street", "").strip() for _, t in tags} - {""}
    plans, _ = street_plans(rows, OsmStreets(names))
    sites, _ = match_sites(rows, [(i, t["name"]) for i, t in tags if t.get("name")])

    found = candidates(in_city, plans, sites)
    sample = choose(found, SIZE)
    write_csv("control-addresses.csv", COLUMNS,
              [[c.address_id, "Вінниця", c.street, c.house, f"{c.lat:.5f}", f"{c.lon:.5f}",
                "control", ""] for c in sample])
    write_csv("control-expected.csv", ["address_id", "subqueue"],
              [[c.address_id, c.subqueue] for c in sample])
    counts = Counter(c.subqueue for c in sample)
    print(f"{len(sample)} of {len(found)} possible houses: "
          + ", ".join(f"{q} x{n}" for q, n in sorted(counts.items())))


if __name__ == "__main__":
    main()
