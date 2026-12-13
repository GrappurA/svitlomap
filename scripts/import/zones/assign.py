"""Matched buildings -> subqueue area totals per block, in metres."""
import shapely

from zones.shares import add_building


def block_totals(blocks, buildings):
    """[{subqueue: m2}] per block, and how many buildings fell in no block.

    `buildings` is a list of (projected polygon, subqueues). A building belongs to the block
    holding its representative point.
    """
    totals = [{} for _ in blocks]
    if not buildings:
        return totals, 0
    polygons = [polygon for polygon, _ in buildings]
    points = shapely.point_on_surface(polygons)
    found, block_ids = shapely.STRtree(blocks).query(points, predicate="intersects")
    block_of = {}
    for building, block in zip(found.tolist(), block_ids.tolist()):
        block_of.setdefault(building, block)
    for index, (polygon, subqueues) in enumerate(buildings):
        if index in block_of:
            add_building(totals[block_of[index]], subqueues, polygon.area)
    return totals, len(buildings) - len(block_of)
