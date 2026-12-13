"""Give places the subqueues of the building they are in or next to. Pure logic."""
import math

from common.geo import METRES_PER_DEGREE, contains, distance_to_outline

NEAR_METRES = 30
CELL = 0.001  # degrees: about 110 m of latitude, 70 m of longitude in Lviv


def _cell(value):
    return math.floor(value / CELL)


class BuildingIndex:
    """Grid over all buildings: one without subqueues still tells that a place is inside it."""

    def __init__(self, features):
        self._cells = {}
        for item in features:
            subqueues = item["properties"].get("q") or []
            ring = item["geometry"]["coordinates"][0]
            lons, lats = [p[0] for p in ring], [p[1] for p in ring]
            # Widen the box so a point's own cell lists every building within NEAR_METRES.
            pad_lat = NEAR_METRES / METRES_PER_DEGREE
            pad_lon = pad_lat / math.cos(math.radians(max(lats)))
            for x in range(_cell(min(lons) - pad_lon), _cell(max(lons) + pad_lon) + 1):
                for y in range(_cell(min(lats) - pad_lat), _cell(max(lats) + pad_lat) + 1):
                    self._cells.setdefault((x, y), []).append((ring, subqueues))

    def subqueues_at(self, lat, lon):
        """A place inside buildings takes only theirs, even if that is none.

        Outside every outline it takes the nearest matched building within NEAR_METRES.
        """
        candidates = self._cells.get((_cell(lon), _cell(lat)), [])
        inside = [q for ring, q in candidates if contains(ring, lon, lat)]
        if inside:
            return sorted({name for q in inside for name in q})
        best, found = NEAR_METRES, []
        for ring, q in candidates:
            if not q:
                continue
            distance = distance_to_outline(ring, lon, lat)
            if distance <= best:
                best, found = distance, q
        return sorted(found)


def map_places(places, index):
    """Seed places -> MapPlace entries of data/out/places.json."""
    return [{
        "id": place["id"],
        "name": place["name"],
        "category": place["category"],
        "lat": place["lat"],
        "lon": place["lon"],
        "openingHours": place["opening_hours"],
        "source": place["source"],
        "subqueues": index.subqueues_at(place["lat"], place["lon"]),
        "generator": False,
    } for place in places]
