"""Road and rail lines -> city blocks, in metres.

Lines are noded, each edge between crossings is simplified on its own (its ends stay put, so
neighbouring blocks keep sharing the same edge and no gaps open), then noded again and
polygonized. Blocks come back with exteriors counter-clockwise and holes clockwise: the
block is always on the LEFT of its ring's direction of travel.
"""
import shapely
from shapely.geometry import LineString
from shapely.geometry.polygon import orient

TOLERANCE_M = 1.5


def road_lines(elements, projection):
    """Projected LineStrings of the Overpass `out geom` ways."""
    lines = []
    for element in elements:
        points = element.get("geometry") or []
        coords = [projection.forward(p["lon"], p["lat"]) for p in points if p]
        if len(coords) >= 2:
            lines.append(LineString(coords))
    return lines


def city_blocks(lines, tolerance=TOLERANCE_M):
    """Polygons of the faces the lines enclose."""
    edges = shapely.get_parts(shapely.unary_union(lines))
    edges = shapely.simplify(edges, tolerance, preserve_topology=False)
    edges = [e for e in edges if not e.is_empty and e.length > 0]
    noded = shapely.get_parts(shapely.unary_union(edges))
    faces = shapely.get_parts(shapely.polygonize(noded))
    return [orient(face, 1.0) for face in faces if face.area > 0]
