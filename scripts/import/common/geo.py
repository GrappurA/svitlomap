"""Small planar geometry for building outlines. Pure logic.

Rings are closed lists of [lon, lat] points, as in GeoJSON.
"""
import math

METRES_PER_DEGREE = 111_320


def _area_terms(ring):
    """(doubled signed area, x moment, y moment), relative to the first point."""
    x0, y0 = ring[0]
    area = mx = my = 0.0
    for (ax, ay), (bx, by) in zip(ring, ring[1:]):
        ax, ay, bx, by = ax - x0, ay - y0, bx - x0, by - y0
        cross = ax * by - bx * ay
        area += cross
        mx += (ax + bx) * cross
        my += (ay + by) * cross
    return area, mx, my


def area(ring):
    """Unsigned area in square degrees; only good for comparing nearby rings."""
    return abs(_area_terms(ring)[0]) / 2


def centroid(ring):
    """(lon, lat) of the area centroid; the mean of the points if the ring is flat."""
    doubled, mx, my = _area_terms(ring)
    if abs(doubled) < 1e-14:
        points = ring[:-1]
        return tuple(sum(axis) / len(points) for axis in zip(*points))
    return ring[0][0] + mx / (3 * doubled), ring[0][1] + my / (3 * doubled)


def contains(ring, lon, lat):
    """Even-odd ray casting."""
    inside = False
    for (ax, ay), (bx, by) in zip(ring, ring[1:]):
        if (ay > lat) != (by > lat) and lon < ax + (lat - ay) / (by - ay) * (bx - ax):
            inside = not inside
    return inside


def distance_to_outline(ring, lon, lat):
    """Metres from the point to the nearest edge of the ring."""
    scale_x = METRES_PER_DEGREE * math.cos(math.radians(lat))
    best = math.inf
    for (ax, ay), (bx, by) in zip(ring, ring[1:]):
        ax, ay = (ax - lon) * scale_x, (ay - lat) * METRES_PER_DEGREE
        bx, by = (bx - lon) * scale_x, (by - lat) * METRES_PER_DEGREE
        dx, dy = bx - ax, by - ay
        length = dx * dx + dy * dy
        t = max(0.0, min(1.0, -(ax * dx + ay * dy) / length)) if length else 0.0
        best = min(best, math.hypot(ax + t * dx, ay + t * dy))
    return best
