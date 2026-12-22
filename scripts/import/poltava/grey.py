"""The addressed buildings the company's PDF leaves grey, one entry per address. Pure logic."""
from addresses.streets import key_of
from citylist.colour import match_outline
from citylist.streets import groups
from poltava.form_match import osm_keys_of


def _streets(items, place, former):
    """{OSM key: (group of its spellings, {former keys}, {other streets' keys})} of one settlement."""
    keys = {key_of(s) for _, _, own, found in items if own == place for s, _ in found}
    keys = {k for k in keys if k[1]}
    out = {}
    for group in groups(keys):
        old = {key_of(n) for k in group for n in former.get(k, ())} - keys
        for key in group:
            out[key] = set(group), old, keys - set(group)
    return out


def grey_addresses(items, plans, former):
    """[{settlement, street, house, osm, tiers, rivals, buildings}], sorted.

    items: settlements.outlines(); plans: {settlement: {OSM key: Street}} after the PDF's rules;
    former: former.former_names(). street: the key of the spelling on the building; tiers and
    rivals: form_match.find_street(); buildings: ids of the grey outlines with this address."""
    out, streets = {}, {}
    for element, _, place, addresses in items:
        if place is None or not addresses or match_outline(addresses, plans.get(place, {}))[0]:
            continue
        if place not in streets:
            streets[place] = _streets(items, place, former.get(place, {}))
        for name, number in addresses:
            key = key_of(name)
            if key not in streets[place]:
                continue
            group, old, rivals = streets[place][key]
            for house in osm_keys_of(number):
                entry = out.setdefault((place, key, house), {
                    "settlement": place, "street": list(key), "house": house, "osm": name,
                    "tiers": [[list(key)], sorted(map(list, group - {key})), sorted(map(list, old))],
                    "rivals": sorted(map(list, rivals)), "buildings": []})
                entry["buildings"].append(element["id"])
    return [out[slot] for slot in sorted(out)]
