"""Shared reading, grouping and CSV writing for the grey-house lists. Reads only; no network."""
import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
OUT = ROOT / "docs" / "grey-houses"
sys.path.insert(0, str(ROOT / "scripts" / "import"))

from addresses.streets import key_of  # noqa: E402
from common.address_key import house_key  # noqa: E402

COLUMNS = ["місто", "вулиця на сайті", "вулиця на мапі", "будинок", "будинків на мапі",
           "чому сірий", "уже відома відповідь", "ваша відповідь"]
NO_STREET = "вулиці немає у списку компанії"
NO_HOUSE = "вулиця є, номера немає у списку"


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def grey_ids(city_folder=""):
    """Ids of the outlines the current map leaves uncoloured."""
    features = read_json(DATA / "out" / city_folder / "buildings.geojson")["features"]
    return {f["id"] for f in features if not f["properties"].get("q")}


def on_colour(elements, city_folder=""):
    """{(street key, house key)} that some coloured outline carries, with its town left aside."""
    grey = grey_ids(city_folder)
    drawn = {f["id"] for f in read_json(DATA / "out" / city_folder / "buildings.geojson")["features"]}
    painted, found = drawn - grey, set()
    for e in elements:
        tags = e.get("tags") or {}
        street, house = tags.get("addr:street"), tags.get("addr:housenumber")
        if street and house and e["id"] in painted:
            found.add((key_of(street.strip()), house_key(house.strip())))
    return found


def without_coloured(rows, coloured):
    """Drop an address that the map already colours on another building (same town is assumed
    only where the city has one; elsewhere the pair is rare enough to drop too)."""
    return [r for r in rows if (key_of(r["street"]), house_key(r["house"])) not in coloured]


def natural(text):
    return [(0, int(p), "") if p.isdigit() else (1, 0, p)
            for p in re.findall(r"\d+|\D+", text.upper())]


def group(entries):
    """entries: dicts with id, town, street, house, why, and optionally site, known.

    One row per address (town, street key, house key)."""
    rows = {}
    for e in entries:
        slot = (e["town"], key_of(e["street"]), house_key(e["house"]))
        row = rows.setdefault(slot, {**e, "ids": set(), "spelled": Counter()})
        row["ids"].add(e["id"])
        row["spelled"][e["street"]] += 1
    for row in rows.values():
        row["street"] = min(row["spelled"], key=lambda n: (-row["spelled"][n], n))
    return list(rows.values())


def ordered(rows):
    """Streets with the most grey buildings first; houses in natural order."""
    totals = Counter()
    for r in rows:
        totals[(r["town"], key_of(r["street"]))] += len(r["ids"])
    return sorted(rows, key=lambda r: (-totals[(r["town"], key_of(r["street"]))], r["town"],
                                       key_of(r["street"]), natural(r["house"])))


def write(name, rows):
    OUT.mkdir(parents=True, exist_ok=True)
    with (OUT / name).open("w", encoding="utf-8-sig", newline="") as handle:
        out = csv.writer(handle)
        out.writerow(COLUMNS)
        for r in ordered(rows):
            out.writerow([r["town"], r.get("site", ""), r["street"], r["house"], len(r["ids"]),
                          r["why"], r.get("known", ""), ""])
    print(f"{name}: {len(rows)} addresses, {sum(len(r['ids']) for r in rows)} buildings")
