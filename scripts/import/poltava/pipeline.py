"""Rows and OSM outlines -> coloured buildings, for one set of rules. Pure logic."""
from collections import Counter, defaultdict
from copy import deepcopy

from addresses.streets import key_of
from citylist.colour import colour
from citylist.plans import street_plans
from citylist.settlements import settlement_of
from poltava.whole import CLEAN, DOUBTED, SPLIT, spread, verdicts

# what each layer adds; the first two are shipped, the third is only measured
LAYERS = {
    "named houses only": (),
    "+ whole streets, no contradiction": (CLEAN,),
    "+ whole streets with houses elsewhere or in doubt (not shipped)": (CLEAN, SPLIT, DOUBTED),
}
SHIPPED = "+ whole streets, no contradiction"


def road_names(roads, boundaries):
    """{settlement: names of the OSM roads that lie mostly in it}: a road along a boundary is not
    a street of both sides."""
    out = defaultdict(set)
    for road in roads:
        name = (road.get("tags") or {}).get("name")
        if name and key_of(name)[1]:
            places = Counter(settlement_of({}, (p["lon"], p["lat"]), boundaries)
                             for p in road.get("geometry") or [] if p)
            for place, points in places.items():
                if place and points * 2 > sum(places.values()):
                    out[place].add(name)
    return out


def matched_streets(rows, doubts, names, former):
    """({settlement: {OSM key: Street}}, unmatched, {settlement: verdicts}): the slow part, done once."""
    matched, unmatched, found = {}, {}, {}
    for place in sorted({r.settlement for r in rows}):
        own = [r for r in rows if r.settlement == place]
        about = names.get(place, {}), former.get(place)
        matched[place], unmatched[place] = street_plans(own, *about)
        found[place] = verdicts(own, [d for d in doubts if d.settlement == place], *about)
    return matched, unmatched, found


def coloured(items, matched, found, allowed):
    """(colour()'s answer, the plans it used) with the whole streets of `allowed` verdicts."""
    plans = deepcopy(matched)  # one deepcopy, so spellings of one street go on sharing their Street
    for place in plans:
        spread([i for i in items if i[2] == place], plans[place], found[place], allowed)
    return colour(items, plans), plans
