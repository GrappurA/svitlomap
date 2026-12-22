"""Which settlement an outline stands in, and the addresses it carries. Pure logic.

Equal street names in neighbouring villages must not mix, so a building is matched only against
the rows of its own settlement: the OSM boundary its centre is in. Outside every boundary,
addr:city or addr:place names it; else it has no settlement and stays grey.
"""
from addresses.buildings import ring_of
from addresses.register_match import place_points
from common.geo import centroid, contains


def address_of(tags):
    """(addr:street, addr:housenumber) or None."""
    street, number = tags.get("addr:street"), tags.get("addr:housenumber")
    if not street or not number or not street.strip() or not number.strip():
        return None
    return street.strip(), number.strip()


def settlement_of(tags, centre, boundaries):
    """boundaries: {settlement: [outer ring]}."""
    for name, rings in boundaries.items():
        if any(contains(ring, *centre) for ring in rings):
            return name
    named = (tags.get("addr:city") or tags.get("addr:place") or "").strip()
    return named if named in boundaries else None


def outlines(elements, boundaries, nodes=()):
    """[(element, ring, settlement, [addresses])] for every usable building outline.

    nodes: OSM address points; one inside an outline with no address of its own gives it one."""
    out = []
    for element in elements:
        ring = ring_of(element)
        if ring is None:
            continue
        tags = element.get("tags") or {}
        own = address_of(tags)
        out.append((element, ring, settlement_of(tags, centroid(ring), boundaries),
                    [own] if own else []))
    points = [(n["lon"], n["lat"], address_of(n.get("tags") or {})) for n in nodes]
    points = [p for p in points if p[2]]
    addressed = {element["id"] for element, _, _, found in out if found}
    placed = place_points([(lon, lat) for lon, lat, _ in points],
                          [(element["id"], ring) for element, ring, _, _ in out], addressed,
                          near_m=0)
    for element, _, _, found in out:
        if element["id"] not in addressed:
            found.extend(sorted({points[i][2] for i in placed.get(element["id"], ())}))
    return out


def place_by_id(items, placed):
    """outlines() with a settlement given by hand to those that have none. placed: {id: settlement}."""
    return [(element, ring, settlement or placed.get(element["id"]), addresses)
            for element, ring, settlement, addresses in items]
