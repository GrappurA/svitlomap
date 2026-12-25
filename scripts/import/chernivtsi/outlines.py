"""Which addresses an outline is matched by: OSM's own, the register's, or neither. Pure logic."""
from addresses.register_match import place_points
from citylist.colour import match_outline

# An address no list has: the building stays grey and counts as addressed.
DISAGREE = ("OSM і реєстр у різних групах", "1")


def with_register(items, points, settlement):
    """[(item, [register addresses])]: points inside an outline of the settlement."""
    own = [(element["id"], ring) for element, ring, place, _ in items if place == settlement]
    placed = place_points([(p[0], p[1]) for p in points], own, set(), near_m=0)
    return [(item, sorted({(points[i][2], points[i][3]) for i in placed.get(item[0]["id"], ())}))
            for item in items]


def settle(pairs, plans):
    """(items for colour(), counts).

    One source names the subqueue: its addresses are used. Both do and differ: grey."""
    out, counts = [], {"osm": 0, "register": 0, "same": 0, "differ": 0}
    for (element, ring, place, osm), register in pairs:
        by_osm = match_outline(osm, plans.get(place, {}))[0]
        by_register = match_outline(register, plans.get(place, {}))[0]
        if by_osm and by_register:
            same = by_osm == by_register
            counts["same" if same else "differ"] += 1
            addresses = sorted({*osm, *register}) if same else [DISAGREE]
        elif by_register:
            counts["register"] += 1
            addresses = register
        else:
            counts["osm"] += bool(by_osm)
            addresses = osm or register
        out.append((element, ring, place, addresses))
    return out, counts
