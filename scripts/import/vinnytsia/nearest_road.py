"""Стрижавка: a building takes the subqueues of the nearest listed street. Pure logic.

VOE lists Стрижавка by street name only. Each building looks for the nearest named OSM road
within REACH_M of its centre whose name is a Стрижавка street in VOE's list, and takes that
street's subqueues (a street listed under two subqueues gives both: «кілька черг»). A building
whose own addr:street is a listed street takes that street instead.
"""
import math

from shapely import STRtree
from shapely.geometry import LineString, Point

REACH_M = 40
METRES_PER_DEGREE = 111_320


class Metres:
    """Flat projection around a point: good to well under a metre across a small town."""

    def __init__(self, lon0, lat0):
        self.lon0, self.lat0 = lon0, lat0
        self.kx = METRES_PER_DEGREE * math.cos(math.radians(lat0))

    def __call__(self, lon, lat):
        return (lon - self.lon0) * self.kx, (lat - self.lat0) * METRES_PER_DEGREE


class NearestStreet:
    """roads: [(street key, [(lon, lat), ...])] of listed streets only."""

    def __init__(self, roads, metres, reach=REACH_M):
        self.reach = reach
        self.metres = metres
        self.keys, lines = [], []
        for key, points in roads:
            if len(points) >= 2:
                self.keys.append(key)
                lines.append(LineString([metres(lon, lat) for lon, lat in points]))
        self.lines = lines
        self.tree = STRtree(lines)

    def find(self, lon, lat):
        """The key of the nearest listed street within reach, or None."""
        point = Point(self.metres(lon, lat))
        best = None
        for index in self.tree.query(point, predicate="dwithin", distance=self.reach):
            distance = self.lines[index].distance(point)
            if distance <= self.reach and (best is None or distance < best[0]):
                best = (distance, self.keys[index])
        return best[1] if best else None
