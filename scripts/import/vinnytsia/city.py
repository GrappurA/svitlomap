"""Вінниця: give addressed OSM buildings the subqueues VOE lists for their street. Pure logic.

Per OSM street, VOE's rows give house lists by subqueue («numbered») and subqueues where VOE
names the street with no numbers («whole»). A house takes every subqueue whose list holds it;
a building listed under 2+ subqueues gets them all («кілька черг»). A whole-street mention only
counts on a street VOE never lists with numbers: there it is the whole street; on a street with
numbered lists it is a part VOE did not spell out («вул.Хм.Шосе» beside «Хм.шосе 2,2а,4»), and
using it would colour houses wrongly. A house VOE's lists leave out can have an answer of its own
(answers.py).
"""
from dataclasses import dataclass, field

from addresses.houses import osm_house_keys
from addresses.streets import key_of
from vinnytsia.aliases import osm_name_for
from voe.house_list import parse_houses


@dataclass
class StreetPlan:
    numbered: dict = field(default_factory=dict)  # subqueue -> HouseList
    whole: set = field(default_factory=set)       # subqueues
    voe_names: set = field(default_factory=set)
    answers: dict = field(default_factory=dict)   # house key -> subqueues

    def subqueues(self, house_keys):
        found = {q for q, houses in self.numbered.items()
                 if any(houses.has(key) for key in house_keys)}
        if not found and not self.numbered:
            found = set(self.whole)
        if not found:
            found = {q for key in house_keys for q in self.answers.get(key, ())}
        return sorted(found)


def street_plans(rows, osm):
    """({OSM street key: StreetPlan}, [VOE (name, type) not found]) for Вінниця's street rows.

    osm: street_match.OsmStreets of the town's addr:street names."""
    plans, missing, cache = {}, [], {}
    for row in rows:
        if row.area != "vinnytsia" or row.street is None:
            continue
        lookup = (row.street, row.kind)
        if lookup not in cache:
            cache[lookup] = osm.find(row.street, row.kind, osm_name_for(*lookup))
        key = cache[lookup]
        if key is None:
            if lookup not in missing:
                missing.append(lookup)
            continue
        plan = plans.setdefault(key, StreetPlan())
        plan.voe_names.add(row.street)
        if row.houses is None:
            plan.whole.add(row.subqueue)
        else:
            plan.numbered.setdefault(row.subqueue, parse_houses("")).add(parse_houses(row.houses))
    return plans, missing


def address_of(element):
    """(addr:street, addr:housenumber) or None."""
    tags = element.get("tags") or {}
    street, number = tags.get("addr:street"), tags.get("addr:housenumber")
    if not street or not number:
        return None
    return street.strip(), number.strip()


def building_subqueues(address, plans):
    """(subqueues, OSM street key or None, house keys) of one addressed building."""
    street, number = address
    key = key_of(street)
    keys = osm_house_keys(number)
    plan = plans.get(key)
    if plan is None or not keys:
        return [], (key if plan else None), keys
    return plan.subqueues(keys), key, keys
