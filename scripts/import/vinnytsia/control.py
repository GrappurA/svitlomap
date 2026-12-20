"""Choose the control sample: Вінниця houses whose підчерга VOE's PDF states beyond doubt. Pure logic.

A house qualifies when its OSM number is one house, the PDF names that house itself (not only a
range around it), exactly one підчерга holds it, VOE never names its street without numbers under
another підчерга, and no named site on the outline says otherwise. A підчерга with fewer than
ENOUGH such houses is filled up with houses of streets VOE gives whole to that підчерга alone.
"""
import hashlib
from collections import Counter
from dataclasses import dataclass

from vinnytsia.city import address_of, building_subqueues

ENOUGH = 4  # houses a підчерга should have: 50 over 12


@dataclass(frozen=True)
class Control:
    address_id: str
    street: str
    house: str
    lat: float
    lon: float
    subqueue: str


def address_id(street_key, house_key):
    return f"{street_key[0]} {' '.join(street_key[1])}/{house_key}"


def candidates(outlines, plans, site_subqueues):
    """{address id: (street key, Control)} of the houses that qualify."""
    found, backup, refused = {}, {}, set()
    for element, _, (lon, lat) in outlines:
        address = address_of(element)
        if not address:
            continue
        subqueues, key, keys = building_subqueues(address, plans)
        if len(subqueues) != 1 or len(keys) != 1:
            continue
        subqueue, house = subqueues[0], keys[0]
        if plans[key].whole - {subqueue}:
            continue
        identity = address_id(key, house)
        listed = plans[key].numbered.get(subqueue)
        if plans[key].numbered and (listed is None or house not in listed.exact):
            continue
        if site_subqueues.get(element["id"], {subqueue}) != {subqueue}:
            refused.add(identity)
        group = found if plans[key].numbered else backup
        group.setdefault(identity, (key, Control(identity, *address, round(lat, 5), round(lon, 5),
                                                 subqueue)))
    found = {i: c for i, c in found.items() if i not in refused}
    have = Counter(control.subqueue for _, control in found.values())
    for identity in sorted(set(backup) - refused, key=_order):
        subqueue = backup[identity][1].subqueue
        streets = {key for key, control in found.values() if control.subqueue == subqueue}
        if have[subqueue] < ENOUGH and backup[identity][0] not in streets:
            found[identity] = backup[identity]
            have[subqueue] += 1
    return found


def _order(identity):
    """A fixed shuffle: the same data always gives the same sample."""
    return hashlib.sha256(identity.encode("utf-8")).hexdigest()


def choose(found, size):
    """size Controls, as even over the підчерги as they allow.

    Each round takes one house per підчерга, those with the fewest streets first, from the street
    used least so far: a street repeats only when the підчерга has no unused one left."""
    queues = {}
    for identity in sorted(found, key=_order):
        key, control = found[identity]
        queues.setdefault(control.subqueue, []).append((key, control))
    if len(found) < size:
        raise ValueError(f"only {len(found)} control houses, {size} wanted")
    streets = {q: len({key for key, _ in items}) for q, items in queues.items()}
    order = sorted(queues, key=lambda q: (streets[q], q))
    chosen, used = [], Counter()
    while len(chosen) < size:
        for q in order:
            if queues[q] and len(chosen) < size:
                pick = min(queues[q], key=lambda item: used[item[0]])
                queues[q].remove(pick)
                used[pick[0]] += 1
                chosen.append(pick[1])
    return sorted(chosen, key=lambda c: _order(c.address_id))
