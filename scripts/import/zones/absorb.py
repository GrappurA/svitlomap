"""Give small or thin blocks with no matched buildings their neighbour's subqueue. Pure logic.

Traffic islands, medians and strips between tracks would otherwise show as holes with
their own outlines. Long slivers between parallel roads or tracks stay blank: filled, they ran
out of the city as coloured strips.
"""
import shapely

SMALL_M2 = 10_000
THIN_M = 20  # mean width, 2 * area / perimeter
LONG_M = 250  # longest side of the smallest enclosing rectangle


def _longest_side(polygon):
    corners = list(shapely.oriented_envelope(polygon).exterior.coords)
    return max(((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2) ** 0.5
               for p, q in zip(corners, corners[1:]))


def is_filler(polygon, totals):
    if totals or _longest_side(polygon) > LONG_M:
        return False
    return polygon.area < SMALL_M2 or 2 * polygon.area / polygon.length < THIN_M


def drop_far(blocks, won, labels, houses, reach):
    """labels without the fills farther than `reach` m from every house (polygons).

    won: the labels before absorb; reach None keeps every fill."""
    if reach is None or not houses:
        return list(labels)
    tree = shapely.STRtree(houses)
    return [label if label == own or len(tree.query(block, predicate="dwithin", distance=reach))
            else own for block, own, label in zip(blocks, won, labels)]


def _segments(polygon):
    for ring in [polygon.exterior, *polygon.interiors]:
        points = list(ring.coords)
        yield from ((p, q) for p, q in zip(points, points[1:]) if p != q)


def absorb(blocks, totals, labels):
    """A new label list: each filler takes the label it shares the longest border with.

    Repeats, so a chain of fillers is filled from its coloured end.
    """
    owner = {s: i for i, block in enumerate(blocks) for s in _segments(block)}
    result = list(labels)
    pending = [i for i, block in enumerate(blocks)
               if result[i] is None and is_filler(block, totals[i])]
    while pending:
        found = {}
        for index in pending:
            shared = {}
            for p, q in _segments(blocks[index]):
                other = owner.get((q, p))
                if other is not None and result[other] is not None:
                    length = ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2) ** 0.5
                    shared[result[other]] = shared.get(result[other], 0.0) + length
            if shared:
                found[index] = max(sorted(shared.items()), key=lambda item: item[1])[0]
        if not found:
            break
        for index, label in found.items():
            result[index] = label
        pending = [i for i in pending if i not in found]
    return result
