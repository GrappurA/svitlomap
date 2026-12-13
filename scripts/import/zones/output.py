"""Coloured areas and borders -> the zones GeoJSON FeatureCollection.

Polygon features carry {"z": subqueue}; LineString features {"a": right, "b": left}.
"""
import shapely
from shapely.geometry import Polygon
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


def _to_lonlat_grid(polygon, projection):
    """The polygon in lon/lat snapped to the output precision, as valid polygons.

    Plain rounding can fold a narrow piece over itself; snapping the whole geometry cannot.
    """
    def transform(coords):
        return [projection.inverse(x, y) for x, y in coords]

    lonlat = Polygon(transform(polygon.exterior.coords),
                     [transform(hole.coords) for hole in polygon.interiors])
    snapped = shapely.set_precision(lonlat, 10 ** -DECIMALS)
    return [part for part in shapely.get_parts(snapped)
            if part.geom_type == "Polygon" and not part.is_empty]


def _rounded(coords):
    return [[round(lon, DECIMALS), round(lat, DECIMALS)] for lon, lat in coords]


def area_features(blocks, labels, projection):
    """One Polygon feature per dissolved area of touching same-subqueue blocks."""
    by_label = {}
    for polygon, label in zip(blocks, labels):
        if label is not None:
            by_label.setdefault(label, []).append(polygon)
    features = []
    for label in sorted(by_label):
        for part in shapely.get_parts(shapely.unary_union(by_label[label])):
            for piece in _to_lonlat_grid(part, projection):
                piece = orient(piece, 1.0)
                rings = [_rounded(r.coords) for r in [piece.exterior, *piece.interiors]]
                features.append(_feature("Polygon", rings, {"z": label}))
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
