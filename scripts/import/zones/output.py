"""Coloured areas and borders -> the zones GeoJSON FeatureCollection.

Polygon features carry {"z": subqueue}; LineString features {"a": right, "b": left}.
"""
import shapely
from shapely.geometry.polygon import orient

DECIMALS = 5


def _lonlat(coords, projection):
    out = []
    for x, y in coords:
        lon, lat = projection.inverse(x, y)
        point = [round(lon, DECIMALS), round(lat, DECIMALS)]
        if not out or out[-1] != point:
            out.append(point)
    return out


def _ring(coords, projection):
    ring = _lonlat(coords, projection)
    if ring[0] != ring[-1]:
        ring.append(ring[0])
    return ring if len(ring) >= 4 else None


def area_features(blocks, labels, projection):
    """One Polygon feature per dissolved area of touching same-subqueue blocks."""
    by_label = {}
    for polygon, label in zip(blocks, labels):
        if label is not None:
            by_label.setdefault(label, []).append(polygon)
    features = []
    for label in sorted(by_label):
        for part in shapely.get_parts(shapely.unary_union(by_label[label])):
            part = orient(part, 1.0)
            exterior = _ring(part.exterior.coords, projection)
            if not exterior:
                continue
            holes = [_ring(h.coords, projection) for h in part.interiors]
            features.append(_feature("Polygon", [exterior] + [h for h in holes if h], {"z": label}))
    return features


def border_features(lines, projection):
    features = []
    for line, a, b in lines:
        coords = _lonlat(line.coords, projection)
        if len(coords) >= 2:
            features.append(_feature("LineString", coords, {"a": a} if b is None else {"a": a, "b": b}))
    return features


def _feature(kind, coordinates, properties):
    return {"type": "Feature", "properties": properties,
            "geometry": {"type": kind, "coordinates": coordinates}}
