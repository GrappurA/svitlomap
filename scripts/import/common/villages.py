"""The villages the app covers besides Lviv, and their saved data.

A village's outlines mostly carry no address, so every building inside its boundary takes the
village's one subqueue (підчерга). LOE's printed list may be out of date: `subqueue` is what LOE's live
lookup gives and replaces the PDF's value (docs/obroshyne-plan.md). Check it at each new PDF.
"""
import json
from dataclasses import dataclass

from common.geo import centroid, contains


@dataclass(frozen=True)
class Village:
    name: str      # as LOE's PDF and the app write it
    slug: str      # file name in data/villages/
    relation: int  # OpenStreetMap boundary relation
    subqueue: str


VILLAGES = (
    Village("Оброшине", "obroshyne", 4243971, "4.2"),
)


def village_path(data, village):
    return data / "villages" / f"{village.slug}.json"


def load_villages(data, villages=VILLAGES):
    """[(Village, saved data)]. Stops if a file is missing: a village must not vanish unnoticed."""
    loaded = []
    for village in villages:
        path = village_path(data, village)
        if not path.exists():
            raise SystemExit(f"{path} is missing: run scripts/import/villages/fetch.py first")
        loaded.append((village, json.loads(path.read_text(encoding="utf-8"))))
    return loaded


def box_of(boundary):
    """(min lon, min lat, max lon, max lat) of a boundary: a list of rings."""
    points = [point for ring in boundary for point in ring]
    lons, lats = [p[0] for p in points], [p[1] for p in points]
    return min(lons), min(lats), max(lons), max(lats)


def is_inside(boundary, lon, lat):
    """Whether a point is in any part of the village."""
    return any(contains(ring, lon, lat) for ring in boundary)


def ring_inside(boundary, ring):
    """Whether the centre of a building outline is inside the village."""
    return is_inside(boundary, *centroid(ring))
