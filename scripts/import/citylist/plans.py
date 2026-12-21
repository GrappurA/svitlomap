"""Rows of one settlement -> what each of its streets is listed as. Pure logic.

A house takes every subqueue whose lists hold it. A row with no house numbers colours nothing:
the list is of customers' addresses, so an empty cell does not say «the whole street».
"""
from dataclasses import dataclass, field

from citylist.houses import parse_houses
from citylist.streets import match_streets
from voe.house_list import HouseList


@dataclass
class Street:
    listed: dict = field(default_factory=dict)  # subqueue -> HouseList
    key: tuple = None                           # the street's canonical OSM key

    def subqueues(self, house_keys):
        return sorted(q for q, houses in self.listed.items()
                      if any(houses.has(k) for k in house_keys))

    def houses(self):
        """{house key: sorted subqueues} of every house the list names."""
        out = {}
        for subqueue, houses in self.listed.items():
            for key in houses.exact:
                out.setdefault(key, set()).add(subqueue)
        return {key: sorted(found) for key, found in out.items()}

    def add(self, row):
        self.listed.setdefault(row.subqueue, HouseList()).add(parse_houses(row.houses))


def street_plans(rows, osm_keys, former=None, aliases=None):
    """({OSM key: Street}, {listed name: Street} for names with no OSM street).

    rows: of one settlement. Spellings of one OSM street share one Street.
    former, aliases: streets.match_streets."""
    by_name = {}
    for row in rows:
        if row.street:
            by_name.setdefault(row.street, []).append(row)
    found, used = match_streets(by_name, osm_keys, former, aliases)
    matched, shared = {}, {}
    for key, (canonical, names) in found.items():
        if canonical not in shared:
            shared[canonical] = Street(key=canonical)
            for name in sorted(names):
                for row in by_name[name]:
                    shared[canonical].add(row)
        matched[key] = shared[canonical]
    unmatched = {}
    for name, own in by_name.items():
        if name not in used:
            for row in own:
                unmatched.setdefault(name, Street()).add(row)
    return matched, unmatched
