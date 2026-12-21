"""Table rows -> one entry per settlement, street, house and підчерга. Pure logic."""
from hoe import cells


def read_entries(rows):
    """[{settlement, street, house, subqueue}] from (page, cells) rows, exact repeats dropped."""
    seen = {}
    for page, (settlement, street, houses, subqueue) in rows:
        place, name = cells.settlement(settlement), cells.street(street)
        if not place or not name:
            raise ValueError(f"page {page}: row without a settlement or street: {settlement!r} {street!r}")
        queue = cells.subqueue(subqueue)
        for house in cells.houses(houses):
            seen[(place, name, house, queue)] = None
    return [dict(zip(("settlement", "street", "house", "subqueue"), key)) for key in seen]
