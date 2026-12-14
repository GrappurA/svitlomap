"""Put register address points on OSM building outlines. Pure logic.

A point inside an outline belongs to it. A point inside none goes to the nearest outline within
NEAR_M that has no OSM address and holds no register point of its own: register points often
sit on the plot rather than the roof. Outlines with an OSM address keep their own when it
matches LOE; the caller decides that.
"""
import math

from common.geo import contains, distance_to_outline

NEAR_M = 10
CELL = 0.001  # degrees, about 70 x 110 m


def _bbox(ring):
    lons, lats = [p[0] for p in ring], [p[1] for p in ring]
    return min(lons), min(lats), max(lons), max(lats)


def _cells(box, pad=0.0):
    x0, y0 = math.floor((box[0] - pad) / CELL), math.floor((box[1] - pad) / CELL)
    x1, y1 = math.floor((box[2] + pad) / CELL), math.floor((box[3] + pad) / CELL)
    return [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]


class OutlineIndex:
    """outlines: [(building id, ring)]."""

    def __init__(self, outlines):
        self.outlines = outlines
        self.boxes = [_bbox(ring) for _, ring in outlines]
        self.grid = {}
        for index, box in enumerate(self.boxes):
            for cell in _cells(box):
                self.grid.setdefault(cell, []).append(index)

    def near(self, lon, lat, pad):
        found = set()
        for cell in _cells((lon, lat, lon, lat), pad):
            found.update(self.grid.get(cell, ()))
        return sorted(found)

    def containing(self, lon, lat):
        for index in self.near(lon, lat, 0.0):
            x0, y0, x1, y1 = self.boxes[index]
            if x0 <= lon <= x1 and y0 <= lat <= y1 and contains(self.outlines[index][1], lon, lat):
                return index
        return None


def place_points(points, outlines, addressed, near_m=NEAR_M):
    """{building id: [point index]} for register points.

    points: [(lon, lat)]; outlines: [(building id, ring)]; addressed: ids with an OSM address.
    """
    index = OutlineIndex(outlines)
    placed, loose = {}, []
    for number, (lon, lat) in enumerate(points):
        found = index.containing(lon, lat)
        if found is None:
            loose.append(number)
        else:
            placed.setdefault(outlines[found][0], []).append(number)
    pad = near_m / 111_320 * 1.6  # degrees of longitude are shorter at Lviv
    taken = set(placed)
    for number in loose:
        lon, lat = points[number]
        best = None
        for candidate in index.near(lon, lat, pad):
            building_id, ring = outlines[candidate]
            if building_id in addressed or building_id in taken:
                continue
            distance = distance_to_outline(ring, lon, lat)
            if distance <= near_m and (best is None or (distance, building_id) < best):
                best = (distance, building_id)
        if best:
            placed.setdefault(best[1], []).append(number)
    return placed
