"""Give buildings their subqueues and houses their positions from matched streets. Pure logic."""
from addresses.buildings import match_building, ring_of
from addresses.coords import house_points


class Colouring:
    """One pass over all buildings with one {street name: LOE key}."""

    def __init__(self):
        self.matches = []  # BuildingMatch of each building with an OSM address
        self.subqueues = {}  # building id -> list; only coloured buildings
        self.from_register = set()  # ids coloured by register points
        self.points = {}  # (street key, house key) -> (lat, lon)


def _register_matches(element_id, numbers, register, street_of, catalog):
    found = [match_building(register[n][:2], street_of, catalog) for n in numbers]
    return [m for m in found if m.reason == "ok" and m.subqueues]


def colour(elements, addresses, placed, register, street_of, catalog):
    """addresses: {id: (street, number) or None}; placed: {id: [index into register]}.

    A building's own OSM address comes first; register points colour what it leaves grey.
    """
    result = Colouring()
    matched, register_matched = [], []
    for element in elements:
        element_id = element["id"]
        address = addresses[element_id]
        match = match_building(address, street_of, catalog) if address else None
        if match:
            result.matches.append(match)
            matched.append((match, element_id, ring_of(element)))
        if match and match.subqueues:
            result.subqueues[element_id] = match.subqueues
            continue
        extra = _register_matches(element_id, placed.get(element_id, ()), register,
                                  street_of, catalog)
        if extra:
            register_matched.extend((m, element_id, ring_of(element)) for m in extra)
            result.subqueues[element_id] = sorted({q for m in extra for q in m.subqueues})
            result.from_register.add(element_id)
    result.points = house_points(register_matched)  # OSM-tagged buildings win where both place one
    result.points.update(house_points(matched))
    return result


def add_only(base, extra):
    """base, plus what only extra has: colours for grey buildings, positions for unplaced houses.

    extra is the pass with the hand-made street pairs (aliases.py); it may never change a colour
    or a position that the names alone already gave.
    """
    result = Colouring()
    result.matches = extra.matches
    result.subqueues = {**extra.subqueues, **base.subqueues}
    result.from_register = base.from_register | (extra.from_register - base.subqueues.keys())
    result.points = {**extra.points, **base.points}
    return result
