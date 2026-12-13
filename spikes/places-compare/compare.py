"""Phase 0 spike: how many food/drink places does Overture add on top of OSM?

Usage: python -I compare.py <osm_places.json> <overture.parquet>   (needs duckdb)
"""
import json
import math
import re
import sys
from difflib import SequenceMatcher

import duckdb

CATEGORIES = (
    "restaurant", "cafe", "coffee_shop", "casual_eatery",
    "fast_food_restaurant", "bar", "lounge", "library",
)
CYRILLIC = "абвгґдеєжзиіїйклмнопрстуфхцчшщьюя"
LATIN = ["a", "b", "v", "h", "g", "d", "e", "ie", "zh", "z", "y", "i", "i", "i", "k", "l",
         "m", "n", "o", "p", "r", "s", "t", "u", "f", "kh", "ts", "ch", "sh", "shch", "", "iu", "ia"]
TABLE = str.maketrans(dict(zip(CYRILLIC, LATIN)))
GENERIC = r"\b(cafe|coffee|kafe|kava|restoran|restaurant|bar|pab|pub|pizza|pitsa|house|lviv)\b"


def simple_name(name):
    name = re.sub(r"[^\w\s]", " ", (name or "").lower().translate(TABLE))
    stripped = re.sub(GENERIC, " ", name)
    return "".join((stripped if stripped.strip() else name).split())


def metres(a, b):
    dx = (a[0] - b[0]) * 111_320 * math.cos(math.radians(a[1]))
    dy = (a[1] - b[1]) * 110_540
    return math.hypot(dx, dy)


def similar(a, b):
    if not a or not b:
        return False
    return a in b or b in a or SequenceMatcher(None, a, b).ratio() >= 0.7


def same_place(a, b):
    distance = metres(a["pos"], b["pos"])
    return distance <= 25 or (distance <= 150 and similar(a["name"], b["name"]))


def load_osm(path):
    places = []
    for e in json.load(open(path, encoding="utf-8"))["elements"]:
        point = e.get("center", e)
        tags = e.get("tags", {})
        names = [tags.get(k) for k in ("name", "name:uk", "name:en")]
        for name in {simple_name(n) for n in names if n} or {""}:
            places.append({"pos": (point["lon"], point["lat"]), "name": name})
    return places


def main():
    osm = load_osm(sys.argv[1])
    total_osm = len(json.load(open(sys.argv[1], encoding="utf-8"))["elements"])
    rows = duckdb.connect().execute(
        f"select name, lon, lat, confidence, source from '{sys.argv[2]}' "
        f"where category in {CATEGORIES} and coalesce(operating_status, 'open') = 'open' "
        "order by confidence desc"
    ).fetchall()
    print(f"OSM places: {total_osm}, Overture open food/drink/library: {len(rows)}")
    for threshold in (0.5, 0.75, 0.9):
        new = []
        for name, lon, lat, confidence, source in rows:
            if confidence < threshold:
                continue
            place = {"pos": (lon, lat), "name": simple_name(name), "raw": name}
            if not any(same_place(place, o) for o in osm) and not any(same_place(place, n) for n in new):
                new.append(place)
        print(f"confidence >= {threshold}: {len(new)} new places (+{len(new) / total_osm:.0%} over OSM)")
        if threshold == 0.75:
            step = max(1, len(new) // 25)
            print("  sample:", [p["raw"] for p in new[::step]][:25])


if __name__ == "__main__":
    main()
