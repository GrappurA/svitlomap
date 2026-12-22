"""What a street named without houses colours. Pure logic.

It means the whole street. The list's own evidence: such names stand beside streets with houses in
the same cells, 607 of the city's 835 streets are named so and stand under one підчерга only, and
the few houses the list does name are mostly on the streets it splits. The company's address form
agrees (docs/data-sources.md). So every house of such a street takes its підчерга, except when:
- the street is whole under two or more: nothing at all, not even the houses named;
- it also has houses under another підчерга: only the houses named. The document never calls these
  exceptions, and the form contradicts that reading;
- an ambiguous entry under another підчерга may be this street: only the houses named.
"""
from collections import defaultdict

from addresses.streets import key_of
from citylist.houses import building_keys
from citylist.match import points, typed
from citylist.streets import match_streets
from voe.house_list import HouseList

CLEAN, SPLIT, DOUBTED, CONTRADICTED = "whole", "houses elsewhere", "doubted", "whole twice"


def verdicts(rows, doubts, osm_keys, former=None):
    """{canonical OSM key: (verdict, підчерга or None)} of the streets listed whole.

    The arguments are street_plans', so that both match the same names."""
    whole, housed = defaultdict(set), defaultdict(set)
    for row in rows:
        (housed if row.houses else whole)[row.street].add(row.subqueue)
    found, _ = match_streets({r.street: None for r in rows}, osm_keys, former)
    keys = defaultdict(set)
    for key, (canonical, _) in found.items():
        keys[canonical].add(key)
    out = {}
    for canonical, names in {canonical: names for canonical, names in found.values()}.items():
        own = set().union(*(whole[n] for n in names))
        beside = set().union(*(housed[n] for n in names)) - own
        if len(own) != 1:
            if own:
                out[canonical] = CONTRADICTED, None
            continue
        maybe = {d.subqueue for d in doubts
                 if d.subqueue not in own and any(_may_be(d.street, k) for k in keys[canonical])}
        out[canonical] = (SPLIT if beside else DOUBTED if maybe else CLEAN), next(iter(own))
    return out


def _may_be(name, key):
    kind = typed(name)
    return kind in (None, key[0]) and points(name, key) > 0


def spread(items, plans, found, allowed=(CLEAN,)):
    """Add every OSM house of a whole street to its plan; clear the contradicted ones.

    items: the settlement's outlines; plans: {OSM key: Street}; found: verdicts()."""
    for street in {id(s): s for s in plans.values()}.values():
        if found.get(street.key, (None,))[0] == CONTRADICTED:
            street.listed.clear()
    addresses = [(plans.get(key_of(name)), number) for item in items for name, number in item[3]]
    for street, number in addresses * 2:  # twice: how «18 к1» is read depends on the houses beside it
        verdict, subqueue = found.get(street.key, (None, None)) if street else (None, None)
        if verdict not in allowed:
            continue
        listed = street.houses()
        fresh = [k for k in building_keys(number, listed) if k not in listed]
        if fresh:
            street.listed.setdefault(subqueue, HouseList()).exact.update(fresh)
