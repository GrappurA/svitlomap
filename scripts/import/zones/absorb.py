"""Give small or thin blocks with no matched buildings their neighbour's subqueue. Pure logic.

Traffic islands, medians and strips between tracks would otherwise show as holes with
their own outlines.
"""
SMALL_M2 = 10_000
THIN_M = 20  # mean width, 2 * area / perimeter


def is_filler(polygon, totals):
    if totals:
        return False
    return polygon.area < SMALL_M2 or 2 * polygon.area / polygon.length < THIN_M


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
