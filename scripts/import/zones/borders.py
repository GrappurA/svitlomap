"""Border lines between areas of different subqueues.

Each block ring has its block on the LEFT. A segment walked one way has one block on its
left; walked back, the other. A border keeps the direction that puts a coloured subqueue
on its RIGHT: that one is "a", the left one is "b" (None when uncoloured).
"""
import shapely
from shapely.geometry import MultiLineString


def _rings(polygon):
    yield polygon.exterior.coords
    for hole in polygon.interiors:
        yield hole.coords


def left_labels(blocks, labels):
    """{(p, q): label of the block on the left of p -> q}, for every ring segment."""
    left = {}
    for polygon, label in zip(blocks, labels):
        for ring in _rings(polygon):
            points = list(ring)
            for p, q in zip(points, points[1:]):
                if p != q:
                    left[(p, q)] = label
    return left


def border_segments(left):
    """{(a, b): [(p, q), ...]} with subqueue a on the right of p -> q; each segment once."""
    groups, seen = {}, set()
    for (p, q), label in left.items():
        if (q, p) in seen:
            continue
        seen.add((p, q))
        right = left.get((q, p))
        if label == right:
            continue
        if right is None:
            p, q, right, label = q, p, label, right
        groups.setdefault((right, label), []).append((p, q))
    return groups


def border_lines(blocks, labels):
    """[(LineString, a, b)]: merged border lines, direction kept."""
    lines = []
    for (a, b), segments in sorted(border_segments(left_labels(blocks, labels)).items(),
                                   key=lambda item: (item[0][0], item[0][1] or "")):
        merged = shapely.line_merge(MultiLineString(segments), directed=True)
        lines.extend((line, a, b) for line in shapely.get_parts(merged))
    return lines
