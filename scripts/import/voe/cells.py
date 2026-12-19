"""Give each text line of a block its subqueue. Pure logic.

A cell's label is printed level with the middle of the cell, so in the text it lands:
- at the start of the middle line, when the cell has an odd number of lines: as many lines
  above it as below;
- on a line of its own, after the middle line (odd: one line fewer below than above) or
  between the two middle lines (even: as many below as above).
The block is cut into cells, one label each, so that every label fits that rule as well as
it can (fewest lines off). Lines between two labels of the same subqueue get it whatever the
cut; the cut only matters where the subqueue changes, e.g. on page 1, where «1.1» stands
after the second-to-last line of its cell and «1.2» after the middle line of the next.
"""
from functools import lru_cache

EMPTY_COST = 0.5  # a label with no text of its own: allowed, but a real cell is likelier


def _labels(items):
    """(texts, [(kind, position, subqueue)]): inline labels sit on text t, lone ones at gap g
    (before text g, after text g - 1)."""
    texts, labels = [], []
    for item in items:
        if item[0] == "text":
            if item[2]:
                labels.append(("inline", len(texts), item[2]))
            texts.append(item[1])
        else:
            labels.append(("bare", len(texts), item[1]))
    return texts, labels


def _cost(kind, position, start, end):
    """How far a label at this position is from the middle of cell [start, end); None if out."""
    if kind == "inline":
        if not start <= position < end:
            return None
        return abs((position - start) - (end - 1 - position))
    if not start <= position <= end:
        return None
    if start == end:
        return EMPTY_COST
    above, below = position - start, end - position
    return min(abs(below - above), abs(below - (above - 1)))


def assign(items):
    """[(cell number, subqueue, text)] for every text line of the block; None if no label."""
    texts, labels = _labels(items)
    if not labels:
        return None
    n, m = len(texts), len(labels)

    @lru_cache(maxsize=None)
    def best(k, start):
        """(cost, [cell ends]) covering texts[start:] with labels[k:]."""
        kind, position, _ = labels[k]
        if k == m - 1:
            cost = _cost(kind, position, start, n)
            return (cost, (n,)) if cost is not None else (float("inf"), ())
        nxt = labels[k + 1][1]
        found = (float("inf"), ())
        for end in range(start, min(nxt, n) + 1):
            cost = _cost(kind, position, start, end)
            if cost is None:
                continue
            rest, ends = best(k + 1, end)
            if cost + rest < found[0]:
                found = (cost + rest, (end,) + ends)
        return found

    _, ends = best(0, 0)
    out, start = [], 0
    for cell, ((_, _, subqueue), end) in enumerate(zip(labels, ends)):
        out += [(cell, subqueue, text) for text in texts[start:end]]
        start = end
    return out
