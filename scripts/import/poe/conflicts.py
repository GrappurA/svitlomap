"""Streets and houses the document puts under several підчерги. Recorded, never resolved. Pure."""
from collections import defaultdict


def _groups(items, spellings):
    """{(settlement, street key, type or None): items}: a street with no type joins every type
    of the same name, since it may be any of them."""
    by_name = defaultdict(list)
    for item in items:
        name = spellings[item["settlement"]].key(item["street"])
        by_name[item["settlement"], name].append(item)
    out = {}
    for (settlement, name), found in by_name.items():
        kinds = {i["type"] for i in found if i["type"]} or {None}
        for kind in kinds:
            out[settlement, name, kind] = [i for i in found if i["type"] in (kind, None)]
    return out


def _record(settlement, kind, items, **more):
    return {"settlement": settlement, "type": kind,
            "spellings": sorted({i["street"] for i in items}), **more}


def whole_streets(whole, spellings):
    """Streets without houses under two or more підчерги."""
    out = []
    for (settlement, _, kind), items in _groups(whole, spellings).items():
        queues = sorted({i["subqueue"] for i in items})
        if len(queues) > 1:
            out.append(_record(settlement, kind, items, subqueues=queues))
    return out


def whole_against_houses(whole, numbered, spellings):
    """Streets given whole in one підчерга while another lists some of their houses."""
    out, wholes = [], _groups(whole, spellings)
    listed = _groups(numbered, spellings)
    for (settlement, name, kind), items in wholes.items():
        others = [i for (s, n, k), found in listed.items() if (s, n) == (settlement, name)
                  and (k == kind or None in (k, kind)) for i in found]
        queues = {i["subqueue"] for i in items}
        beside = sorted({i["subqueue"] for i in others} - queues)
        if beside:
            out.append(_record(settlement, kind, items, subqueues=sorted(queues),
                               houses_under=beside))
    return out


def houses(items, spellings):
    """Single houses under two or more підчерги."""
    out = []
    for (settlement, _, kind), found in _groups(items, spellings).items():
        by_house = defaultdict(list)
        for item in found:
            by_house[item["house"]].append(item)
        for house, same in by_house.items():
            queues = sorted({i["subqueue"] for i in same})
            if len(queues) > 1:
                out.append(_record(settlement, kind, same, house=house, subqueues=queues))
    return out
