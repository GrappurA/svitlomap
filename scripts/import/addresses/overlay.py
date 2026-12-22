"""Add accepted single-house answers to the finished colouring. Pure logic."""
from addresses.buildings import BuildingMatch, ring_of
from addresses.coords import house_points
from addresses.houses import display_of, key_of


def overlay(answers, coloured, street_of, catalog, elements):
    """Colour the answers' grey buildings and add their houses to the catalog, with positions.

    Changes coloured and catalog. A building already coloured is left alone. A house the PDF also
    lists (its building was grey for another reason) must have the same підчерга there.
    Returns (ids coloured, ids left alone).
    """
    before = set(coloured.subqueues)
    by_id = {e["id"]: e for e in elements}
    added, kept, matched = {}, set(), []
    for answer in answers:
        grey = [i for i in answer.ids if i not in before]
        kept.update(set(answer.ids) - set(grey))
        if not grey:
            continue
        street_key, house = street_of.get(answer.street), key_of(answer.house)
        if street_key is None or house is None:
            raise ValueError(f"no street or number for {answer.street}, {answer.house}")
        street = catalog.streets[street_key]
        listed = street.houses.get(house)
        if listed and listed["subqueues"] != {answer.subqueue}:
            raise ValueError(f"LOE's PDF differs on {street.name}, {answer.house}")
        for i in grey:
            added.setdefault(i, set()).add(answer.subqueue)
            matched.append((BuildingMatch(street, [house], [answer.subqueue], "ok"), i,
                            ring_of(by_id[i])))
    for match, _, _ in matched:
        entry = match.street.houses.setdefault(
            match.keys[0], {"display": display_of(match.keys[0]), "subqueues": set()})
        entry["subqueues"].update(match.subqueues)
    coloured.subqueues.update({i: sorted(queues) for i, queues in added.items()})
    coloured.points = {**house_points(matched), **coloured.points}
    return set(added), kept
