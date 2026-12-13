"""Which subqueue owns a block, from the matched building area inside it. Pure logic."""

THRESHOLD = 0.6


def add_building(totals, subqueues, area):
    """Add a building's area to {subqueue: area}, split equally between its subqueues."""
    unique = list(dict.fromkeys(subqueues or []))
    if not unique or area <= 0:
        return
    part = area / len(unique)
    for subqueue in unique:
        totals[subqueue] = totals.get(subqueue, 0.0) + part


def winner(totals, threshold=THRESHOLD):
    """The subqueue holding at least `threshold` of the area, or None."""
    total = sum(totals.values())
    if total <= 0:
        return None
    subqueue, area = max(sorted(totals.items()), key=lambda item: item[1])
    return subqueue if area >= threshold * total - 1e-9 else None
