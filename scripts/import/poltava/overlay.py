"""Put the form's accepted answers on what the PDF left grey. Pure logic.

An answer colours the buildings with that very address and adds that house to search. Nothing else
is taken from it, and nothing the PDF colours changes.
"""
from addresses.streets import key_of
from citylist.colour import DIGITS, match_outline
from citylist.plans import Street
from common.geo import area, centroid
from poltava.answers import ACCEPTED
from voe.house_list import HouseList


def _slot(address):
    kind, words = address["street"]
    return address["settlement"], (kind, tuple(words)), address["house"]


def colour_grey(items, features, addresses, results, cov, listed):
    """Colour the grey features in place and count them in cov (colour()'s Coverage).

    items and features are in the same order; listed: {settlement: OSM keys the PDF's plans have}.
    Returns {address slot: (lat, lon)} of the accepted."""
    wanted = {}  # building id -> [(slot, підчерга)]
    for address, result in zip(addresses, results):
        if result["status"] == ACCEPTED:
            for building in set(address["buildings"]):
                wanted.setdefault(building, []).append((_slot(address), result["subqueue"]))
    best = {}
    for (element, ring, place, own), feature in zip(items, features):
        found = wanted.get(element["id"])
        if not found or feature["properties"].get("q"):
            continue
        subqueues = sorted({subqueue for _, subqueue in found})
        feature["properties"]["q"] = subqueues
        cov.coloured += 1
        tally = cov.settlements[place]
        # which grey count it left: the PDF has the street of one of its addresses, or none
        had = "no_house" if any(key_of(s) in listed.get(place, ()) for s, _ in own) else "no_street"
        got = "one" if len(subqueues) == 1 else "several"
        setattr(tally, had, getattr(tally, had) - 1)
        setattr(tally, got, getattr(tally, got) + 1)
        lon, lat = centroid(ring)
        rank = (len(found), -area(ring), element["id"])
        for slot, _ in found:
            if slot not in best or rank < best[slot][0]:
                best[slot] = rank, (round(lat, DIGITS), round(lon, DIGITS))
    return {slot: point for slot, (_, point) in best.items()}


def add_houses(plans, addresses, results):
    """Add each accepted house to the street it stands on, making the street if the PDF lacks it.

    plans: {settlement: {OSM key: Street}}, changed in place. Spellings of one street share a new
    entry only when the form calls them one street too. Returns {address slot: the Street's key}."""
    accepted = [(a, r) for a, r in zip(addresses, results) if r["status"] == ACCEPTED]
    groups = {}
    for address, result in accepted:
        groups.setdefault(_group(address), set()).add(result["street"])
    keys = {}
    for address, result in sorted(accepted, key=lambda pair: _slot(pair[0])):
        place, key, house = _slot(address)
        own = plans.setdefault(place, {})
        street = own.get(key)
        if street is None:
            group = _group(address)
            main = group[1][0] if len(groups[group]) == 1 else key
            street = own.get(main) or Street(key=main)
            own[main] = street
            if main != key:
                own[key] = street
        if house not in street.houses():
            street.listed.setdefault(result["subqueue"], HouseList()).exact.add(house)
        keys[place, key, house] = street.key
    return keys


def _group(address):
    """(settlement, the OSM spellings of the address's street, sorted)."""
    spellings = {(kind, tuple(words)) for tier in address["tiers"][:2] for kind, words in tier}
    return address["settlement"], tuple(sorted(spellings, key=lambda k: (-len(k[1]), k)))


def disagreements(addresses, results, plans_before, found):
    """Accepted answers that differ from what the PDF says of the whole street.

    plans_before: the matched plans; found: whole.verdicts() by settlement."""
    out = []
    for address, result in zip(addresses, results):
        if result["status"] != ACCEPTED:
            continue
        place, key, house = _slot(address)
        street = plans_before.get(place, {}).get(key)
        verdict, whole = found.get(place, {}).get(street.key if street else key, (None, None))
        if whole and whole != result["subqueue"]:
            out.append({"settlement": place, "street": address["osm"], "house": house,
                        "list": whole, "verdict": verdict, "form": result["subqueue"]})
    return out


def apply(items, features, addresses, results, cov, plans, points):
    """Everything above, in order: features, cov, plans and points are changed in place."""
    listed = {place: set(own) for place, own in plans.items()}
    placed = colour_grey(items, features, addresses, results, cov, listed)
    keys = add_houses(plans, addresses, results)
    for slot, point in placed.items():
        points.setdefault((slot[0], keys[slot], slot[2]), point)
