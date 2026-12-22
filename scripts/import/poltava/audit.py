"""What each coloured building rests on, for the two checks (pdf_check.py, form_check.py). Pure logic."""
from addresses.streets import key_of
from citylist.colour import match_outline
from citylist.streets import match_streets


def grounds(items, rows, names, former, named_plans, shipped_plans):
    """[{id, settlement, street, house, subqueue, rule, listed}] of buildings with one підчерга.

    named_plans, shipped_plans: {settlement: {OSM key: Street}} before and after whole streets;
    listed: the names of the list that this OSM street took."""
    listed = {}
    for place in shipped_plans:
        own = {r.street: None for r in rows if r.settlement == place}
        listed[place], _ = match_streets(own, names.get(place, {}), former.get(place))
    out = []
    for element, _, place, addresses in items:
        plans = shipped_plans.get(place, {})
        subqueues, _, _ = match_outline(addresses, plans)
        if len(subqueues) != 1:
            continue
        street, house = next(a for a in addresses if match_outline([a], plans)[0])
        rule = "named" if match_outline([(street, house)], named_plans[place])[0] else "whole"
        out.append({"id": element["id"], "settlement": place, "street": street, "house": house,
                    "subqueue": subqueues[0], "rule": rule,
                    "listed": sorted(listed[place][key_of(street)][1])})
    return out
