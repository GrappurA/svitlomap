"""streets.json entries and the D1 seed of one such city. Pure logic.

Same tables and `search` rule as Вінниця (vinnytsia/seed.py). Street ids are derived from the
street, stable across imports, inside the city's own hundred million. A village's streets carry
its name («Садова (Крихівці)»). Every street and house the list names is kept, mapped or not.
"""
import hashlib
from collections import Counter

from addresses.houses import display_of
from addresses.streets import key_of
from common.sql import insert_statements
from vinnytsia.seed import HOUSE_COLUMNS, STREET_COLUMNS, display_name, search_file

SPAN = 99_999_999


def assign_ids(identities, first_id):
    ids, taken = {}, set()
    for identity in sorted(identities):
        number = first_id + int(hashlib.sha1(identity.encode("utf-8")).hexdigest()[:8], 16) % SPAN
        while number in taken:
            number = first_id + (number - first_id + 1) % SPAN
        taken.add(number)
        ids[identity] = number
    return ids


def _entry(street_id, name, kind, words, place):
    search = set(words) | (set(key_of(place)[1]) if place else set())
    return {"id": street_id, "name": f"{name} ({place})" if place else name, "type": kind,
            "search": " ".join(sorted(search))}


def build(matched, unmatched, points, osm_names, main, first_id):
    """(streets.json entries, house rows without the city column).

    matched: {settlement: {OSM key: Street}}; unmatched: {settlement: {listed name: Street}};
    points: colour()'s; osm_names: {settlement: {OSM key: Counter of spellings}};
    main: the city itself, whose streets carry no place name."""
    streets = {}  # identity -> (settlement, OSM key or None, listed name, Street)
    for settlement, plans in matched.items():
        for key, street in plans.items():
            if key != street.key:
                continue  # another spelling of a street already taken
            identity = f"{settlement}|{key[0]}|{' '.join(key[1])}"
            streets[identity] = (settlement, key, None, street)
    for settlement, plans in unmatched.items():
        for name, street in plans.items():
            streets[f"{settlement}|list|{name}"] = (settlement, None, name, street)
    ids = assign_ids({i for i, s in streets.items() if s[3].houses()}, first_id)

    entries, rows = [], []
    for identity, street_id in ids.items():
        settlement, key, listed, street = streets[identity]
        place = None if settlement == main else settlement
        if key is None:
            kind, words = key_of(listed)
            entries.append(_entry(street_id, listed, kind, words, place))
        else:
            spellings = osm_names[settlement][key]  # the fullest spelling of the street
            name = min(spellings, key=lambda n: (-spellings[n], n))
            entries.append(_entry(street_id, display_name(name), key[0], key[1], place))
        for house, subqueues in sorted(street.houses().items()):
            lat, lon = points.get((settlement, key, house), (None, None))
            rows += [(street_id, display_of(house), house, q, lat, lon) for q in subqueues]
    return search_file(entries), sorted(rows, key=lambda r: (r[0], r[2], r[3]))


def spellings_of(items):
    """{settlement: {OSM key: Counter of addr:street spellings}} from settlements.outlines()."""
    out = {}
    for _, _, settlement, addresses in items:
        for street, _ in addresses:
            key = key_of(street)
            if settlement and key[1]:
                out.setdefault(settlement, {}).setdefault(key, Counter())[street] += 1
    return out


def seed_sql(city, header, entries, rows):
    streets = [(e["id"], e["name"], e["type"], e["search"], city) for e in entries]
    assert len({s[0] for s in streets}) == len(streets), "street id collision"
    return (header
            + f"DELETE FROM houses WHERE city = '{city}';\nDELETE FROM streets WHERE city = '{city}';\n"
            + "".join(insert_statements("streets", STREET_COLUMNS, streets))
            + "".join(insert_statements("houses", HOUSE_COLUMNS, [(*r, city) for r in rows])))
