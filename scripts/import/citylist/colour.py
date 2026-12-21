"""Colour the outlines and collect the houses for the seed. Pure logic."""
from collections import Counter
from dataclasses import dataclass, field

from addresses.buildings import feature
from addresses.streets import key_of
from citylist.houses import building_keys
from common.geo import area, centroid

DIGITS = 5


@dataclass
class Tally:
    """Addressed buildings of one settlement."""
    one: int = 0
    several: int = 0
    no_street: int = 0  # grey: the settlement's list has no such street
    no_house: int = 0   # grey: the street is listed, the house is not

    @property
    def addressed(self):
        return self.one + self.several + self.no_street + self.no_house

    @property
    def grey(self):
        return self.no_street + self.no_house

    def __add__(self, other):
        return Tally(self.one + other.one, self.several + other.several,
                     self.no_street + other.no_street, self.no_house + other.no_house)


@dataclass
class Coverage:
    settlements: dict = field(default_factory=dict)  # settlement -> Tally
    missed_streets: Counter = field(default_factory=Counter)  # (settlement, OSM street) -> greys
    missed_houses: Counter = field(default_factory=Counter)
    outlines: int = 0
    coloured: int = 0

    @property
    def total(self):
        return sum(self.settlements.values(), Tally())


def match_outline(addresses, plans):
    """(subqueues, [(street key, house key)] listed, street found) for one building."""
    subqueues, houses, street_found = set(), [], False
    for street, number in addresses:
        key = key_of(street)
        plan = plans.get(key)
        if plan is None:
            continue
        street_found = True
        keys = building_keys(number, plan.houses())
        found = plan.subqueues(keys)
        if found:
            subqueues.update(found)
            houses += [(plan.key, k) for k in keys if plan.subqueues([k])]
    return sorted(subqueues), houses, street_found


def colour(items, plans):
    """(features, {(settlement, street key, house key): (lat, lon)}, Coverage).

    items: settlements.outlines(); plans: {settlement: {street key: Street}}. When several
    outlines carry a house, the one with fewer houses wins, then the larger, then the lower id."""
    cov, features, best = Coverage(), [], {}
    for element, ring, settlement, addresses in items:
        cov.outlines += 1
        subqueues, houses, street_found = match_outline(addresses, plans.get(settlement, {}))
        features.append(feature(element, subqueues))
        cov.coloured += bool(subqueues)
        if not addresses or settlement is None:
            continue
        tally = cov.settlements.setdefault(settlement, Tally())
        if len(subqueues) == 1:
            tally.one += 1
        elif subqueues:
            tally.several += 1
        elif street_found:
            tally.no_house += 1
            cov.missed_houses[(settlement, addresses[0][0])] += 1
        else:
            tally.no_street += 1
            cov.missed_streets[(settlement, addresses[0][0])] += 1
        lon, lat = centroid(ring)
        rank = (len(houses), -area(ring), element["id"])
        for street, house in houses:
            slot = (settlement, street, house)
            if slot not in best or rank < best[slot][0]:
                best[slot] = (rank, (round(lat, DIGITS), round(lon, DIGITS)))
    return features, {slot: point for slot, (_, point) in best.items()}, cov
