"""The city's open address register -> addresses with today's street names. Pure logic.

The 2020 file has street, house number and position; the 2026 one position and today's street, no
number. Points of the two that lie within SAME_M are one address. A point counts only when it has
such a partner and its street went where the rest of the old street went: a lone house moved to
another street may have a new number too.
"""
import math
from collections import Counter, defaultdict

SAME_M = 0.5
MOST = 0.8        # of an old street's joined points must agree on its name today
_CELL = 0.0005    # degrees, about 37 x 55 m
_LAT_M, _LON_M = 111_320, 74_100  # metres in a degree at 48.3 N


def _cell(lon, lat):
    return math.floor(lon / _CELL), math.floor(lat / _CELL)


def _nearest(grid, lon, lat):
    x, y = _cell(lon, lat)
    best = None
    for cell in ((x + i, y + j) for i in (-1, 0, 1) for j in (-1, 0, 1)):
        for lon2, lat2, street in grid.get(cell, ()):
            metres = math.hypot((lon2 - lon) * _LON_M, (lat2 - lat) * _LAT_M)
            if metres <= SAME_M and (best is None or metres < best[0]):
                best = (metres, street)
    return best and best[1]


def join(old, new):
    """([(lon, lat, street today, number)], {street today: {former names}}).

    old: [(lon, lat, street, number)]; new: [(lon, lat, street)]; names as names.street_name."""
    grid = defaultdict(list)
    for lon, lat, street in new:
        grid[_cell(lon, lat)].append((lon, lat, street))
    pairs = [(point, _nearest(grid, point[0], point[1])) for point in old]
    went = defaultdict(Counter)
    for (_, _, street, _), today in pairs:
        if today:
            went[street][today] += 1
    names = {}
    for street, counts in went.items():
        today, count = counts.most_common(1)[0]
        if count >= MOST * sum(counts.values()):
            names[street] = today
    points = [(lon, lat, today, number) for (lon, lat, street, number), today in pairs
              if today and names.get(street) == today]
    former = defaultdict(set)
    for street, today in names.items():
        if street != today:
            former[today].add(street)
    return points, dict(former)


def read_new(features, city):
    """[(lon, lat, street as written)] of one city from the 2026 GeoJSON (Point and MultiPoint)."""
    out = []
    for feature in features:
        own, found = feature["properties"], (feature.get("geometry") or {}).get("coordinates") or []
        if own.get("city_name") != city or not own.get("str_doc_name"):
            continue
        for point in found if found and isinstance(found[0], list) else [found]:
            if len(point) >= 2:
                out.append((point[0], point[1], own["str_doc_name"]))
    return out


def read_old(rows):
    """[(lon, lat, street as written, number)] from the 2020 CSV's rows."""
    out = []
    for row in rows:
        position = (row["latlng"] or "").split()  # longitude first, whatever the name says
        if len(position) == 2 and row["addressthoroughfare"] and row["addresslocatordesignator"]:
            out.append((float(position[0]), float(position[1]), row["addressthoroughfare"],
                        row["addresslocatordesignator"].strip()))
    return out
