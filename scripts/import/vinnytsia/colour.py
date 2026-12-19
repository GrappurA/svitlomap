"""Colour the outlines of Вінниця and Стрижавка and collect the houses for the seed. Pure logic."""
from collections import Counter

from addresses.buildings import feature, ring_of
from addresses.streets import key_of
from common.geo import area, centroid, contains
from vinnytsia.city import address_of, building_subqueues
from vinnytsia.report import Coverage

DIGITS = 5


def _inside(rings, lon, lat):
    return any(contains(r, lon, lat) for r in rings)


def town_outlines(elements, city, stryzhavka):
    """([(element, ring, centre)] in Вінниця, the same in Стрижавка)."""
    in_city, in_town = [], []
    for element in elements:
        ring = ring_of(element)
        if ring is None:
            continue
        centre = centroid(ring)
        if _inside(city, *centre):
            in_city.append((element, ring, centre))
        elif _inside(stryzhavka, *centre):
            in_town.append((element, ring, centre))
    return in_city, in_town


def colour_city(outlines, plans, site_subqueues, street_ids):
    """(features, houses, Coverage, OSM spellings per street key).

    houses: {(street id, house key): (subqueues, (lat, lon))}; when several outlines carry a
    house, one tagged with fewer houses wins, then the larger, then the lower id."""
    cov, features, best, spellings = Coverage(), [], {}, {}
    for element, ring, centre in outlines:
        cov.outlines += 1
        address = address_of(element)
        subqueues, key, keys = ([], None, [])
        if address:
            cov.addressed += 1
            subqueues, key, keys = building_subqueues(address, plans)
            if key in plans:
                spellings.setdefault(key, Counter())[address[0]] += 1
        found = set(subqueues)
        if address:
            if len(found) == 1:
                cov.one += 1
            elif found:
                cov.several += 1
            elif key in plans:
                cov.house_unlisted += 1
                cov.whole_unused += bool(plans[key].whole)
            else:
                cov.street_unmatched += 1
        if element["id"] in site_subqueues:
            cov.by_site += 1
            found |= site_subqueues[element["id"]]
        if found:
            cov.coloured_outlines += 1
        features.append(feature(element, sorted(found)))
        if subqueues and key in street_ids:
            rank = (len(keys), -area(ring), element["id"])
            point = (round(centre[1], DIGITS), round(centre[0], DIGITS))
            for house in keys:
                slot = (street_ids[key], house)
                if slot not in best or rank < best[slot][0]:
                    best[slot] = (rank, (tuple(subqueues), point))
    houses = {slot: value for slot, (_, value) in best.items()}
    return features, houses, cov, spellings


def listed_houses(plans, street_ids, houses):
    """Houses VOE names one by one that no outline carries: in the seed without coordinates."""
    extra = {}
    for key, plan in plans.items():
        if key not in street_ids:
            continue
        for subqueue, listed in plan.numbered.items():
            for house in listed.exact:
                slot = (street_ids[key], house)
                if slot not in houses:
                    extra.setdefault(slot, set()).add(subqueue)
    return {slot: (tuple(sorted(q)), None) for slot, q in extra.items()}


def colour_town(outlines, plan, nearest, cov):
    """Features of Стрижавка; counts go into cov."""
    features = []
    for element, ring, centre in outlines:
        cov.stryzhavka += 1
        street = ((element.get("tags") or {}).get("addr:street") or "").strip()
        key = key_of(street) if street else None
        if key in plan:
            cov.stryzhavka_by_address += 1
        else:
            key = nearest.find(*centre)
        subqueues = sorted(plan.get(key, ()))
        if subqueues:
            cov.stryzhavka_coloured += 1
            cov.stryzhavka_several += len(subqueues) > 1
        features.append(feature(element, subqueues))
    return features
