"""Хмельницький and Полтава: only grey houses whose street was not found (low priority)."""
from lists import DATA, NO_STREET, grey_ids, group, on_colour, without_coloured, read_json

from citylist.colour import match_outline
from citylist.former import former_names
from citylist.plans import street_plans
from citylist.seed import spellings_of
from citylist.settlements import outlines
from khmelnytskyi.aliases import ALIASES
from khmelnytskyi.config import SETTLEMENTS
from khmelnytskyi.rows import to_rows
from vinnytsia.area import boundary


def khmelnytskyi():
    folder = DATA / "khmelnytskyi"
    listed = to_rows(read_json(folder / "list.json"))
    admin = (read_json(folder / "osm-boundaries.json")["elements"]
             + read_json(folder / "osm-admin.json")["elements"])
    boundaries = {name: boundary(admin, number) for name, number in SETTLEMENTS.items()}
    nodes = read_json(folder / "osm-addrnodes.json")["elements"]
    items = outlines(read_json(folder / "osm-buildings.json")["elements"], boundaries, nodes)
    names = spellings_of(items)
    former = former_names(read_json(folder / "osm-roads.json")["elements"], boundaries)
    plans = {}
    for place in SETTLEMENTS:
        aliases = {osm: name for (town, osm), name in ALIASES.items() if town == place}
        plans[place], _ = street_plans([r for r in listed if r.settlement == place],
                                       names.get(place, {}), former.get(place), aliases)
    grey, entries = grey_ids("khmelnytskyi"), []
    for element, _, place, addresses in items:
        if element["id"] not in grey or place is None or not addresses:
            continue
        if not match_outline(addresses, plans[place])[2]:
            entries.append({"id": element["id"], "town": place, "street": addresses[0][0],
                            "house": addresses[0][1], "why": NO_STREET})
    return without_coloured(group(entries),
                            on_colour(read_json(folder / "osm-buildings.json")["elements"],
                                      "khmelnytskyi"))


def poltava():
    """From the form run's report: streets the company's form does not have under our name."""
    elements = read_json(DATA / "poltava" / "osm-buildings.json")["elements"]
    tags = {e["id"]: e.get("tags") or {} for e in elements}
    grey, entries = grey_ids("poltava"), []
    for result in read_json(DATA / "poltava" / "lookup" / "report.json")["results"]:
        if result["status"] != "street not in form":
            continue
        for i in result["buildings"]:
            if i not in grey:
                continue
            # The report holds a normalised number; show the map's own spelling where it has one.
            own = tags.get(i, {})
            if not (own.get("addr:street") and own.get("addr:housenumber")):
                own = {}  # the address came from an address point, not the outline
            entries.append({"id": i, "town": result["settlement"],
                            "street": own.get("addr:street", result["osm"]).strip(),
                            "house": own.get("addr:housenumber", result["house"]).strip(),
                            "why": "скрипт не знайшов вулицю у формі компанії"})
    return without_coloured(group(entries), on_colour(elements, "poltava"))
