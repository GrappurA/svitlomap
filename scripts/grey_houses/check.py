"""Checks the lists against the raw OSM buildings and the current map, without the export's code.

    ./.venv/Scripts/python -X utf8 scripts/grey_houses/check.py
"""
import csv
import json
import random
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA, OUT = ROOT / "data", ROOT / "docs" / "grey-houses"
CITIES = {"lviv": ("buildings.json", "", ["lviv.csv"]),
          "vinnytsia": ("vinnytsia/osm-buildings.json", "vinnytsia",
                        ["vinnytsia.csv", "vinnytsia-emergency.csv"]),
          "khmelnytskyi": ("khmelnytskyi/osm-buildings.json", "khmelnytskyi",
                           ["khmelnytskyi-streets.csv"]),
          "poltava": ("poltava/osm-buildings.json", "poltava", ["poltava-streets.csv"])}


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


for city, (raw, folder, files) in CITIES.items():
    colour = {f["id"]: bool(f["properties"].get("q"))
              for f in load(DATA / "out" / folder / "buildings.geojson")["features"]}
    by_address = {}
    for e in load(DATA / raw)["elements"]:
        tags = e.get("tags") or {}
        slot = ((tags.get("addr:street") or "").strip(), (tags.get("addr:housenumber") or "").strip())
        if all(slot) and e["id"] in colour:
            by_address.setdefault(slot, []).append(colour[e["id"]])
    rows = [r for name in files
            for r in csv.DictReader((OUT / name).open(encoding="utf-8-sig", newline=""))]
    missing, too_many, mixed = 0, 0, 0
    for r in rows:
        states = by_address.get((r["вулиця на мапі"], r["будинок"]), [])
        grey = states.count(False)
        # Khmelnytskyi may take an address from a node, not the outline's own tags.
        missing += not grey
        mixed += any(states)
    sample = random.Random(1).sample(rows, 20)
    bad = [(r["вулиця на мапі"], r["будинок"]) for r in sample
           if False not in by_address.get((r["вулиця на мапі"], r["будинок"]), [])]
    duplicates = len(rows) - len({(r["місто"], r["вулиця на мапі"], r["будинок"]) for r in rows})
    print(f"{city}: rows {len(rows)}, buildings {sum(int(r['будинків на мапі']) for r in rows)}; "
          f"grey addressed outlines on map {sum(s.count(False) for s in by_address.values())}; "
          f"rows with no grey outline of that address {missing}; rows where the same address is "
          f"also coloured {mixed}; duplicates {duplicates}; spot check 20, failed {len(bad)} {bad[:3]}")
    print("  why:", dict(Counter(r["чому сірий"] for r in rows)))
    print("  known:", dict(Counter(r["уже відома відповідь"][:40] for r in rows).most_common(12)))
