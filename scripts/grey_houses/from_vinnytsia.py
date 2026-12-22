"""Вінниця and Стрижавка: grey addressed buildings, minus what the user's VOE script has answered."""
import csv
from pathlib import Path

from lists import DATA, NO_HOUSE, NO_STREET, grey_ids, group, on_colour, without_coloured, house_key, key_of, read_json

from vinnytsia.area import STRYZHAVKA, VINNYTSIA, boundary
from vinnytsia.city import address_of, street_plans
from vinnytsia.colour import town_outlines
from vinnytsia.street_match import OsmStreets
from vinnytsia.stryzhavka import road_names, street_subqueues
from voe.parse import parse
from voe.sections import blocks
from common.geo import contains

IN = DATA / "vinnytsia"
RESULTS = Path("D:/Dev/code/voeScript/voe_results.csv")  # outside the project; read only
# A higher rank wins when an address was asked more than once.
RANK = {"error": 1, "not_found": 2, "emergency_outage": 3, "no_subqueue": 4, "no_outage": 5,
        "outage": 6}


def collected():
    """{(town, street key, house key): (status, queue)} from the script's results so far."""
    best = {}
    with RESULTS.open(encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            if not row["street"] or not row["house"]:
                continue
            slot = (row["city"], key_of(row["street"]), house_key(row["house"]))
            rank = RANK.get(row["status"], 0)
            if rank >= RANK.get(best.get(slot, ("", ""))[0], 0):
                best[slot] = (row["status"], row["queue"] or "")
    return best


def rows():
    """(to look up, emergency answers to ask later, {count name: buildings} left out)."""
    voe = parse(blocks((IN / "voe-gpv.txt").read_text(encoding="utf-8")))
    bounds = read_json(IN / "osm-boundaries.json")["elements"]
    city, town = boundary(bounds, VINNYTSIA), boundary(bounds, STRYZHAVKA)
    elements = read_json(IN / "osm-buildings.json")["elements"]
    in_city, in_town = town_outlines(elements, city, town)
    names = {(e.get("tags") or {}).get("addr:street", "").strip() for e, _, _ in in_city}
    plans, _ = street_plans(voe, OsmStreets(n for n in names if n))
    roads = read_json(IN / "osm-roads.json")["elements"]
    town_names = road_names(roads, lambda lon, lat: any(contains(r, lon, lat) for r in town))
    town_plan, _ = street_subqueues(voe, town_names)

    grey, answers = grey_ids("vinnytsia"), collected()
    todo, later, left_out = [], [], {}
    for place, items, listed in (("Вінниця", in_city, plans), ("Стрижавка", in_town, town_plan)):
        for element, _, _ in items:
            address = address_of(element)
            if element["id"] not in grey or not address:
                continue
            street, house = address
            status, queue = answers.get((place, key_of(street), house_key(house)), ("", ""))
            entry = {"id": element["id"], "town": place, "street": street, "house": house,
                     "why": NO_HOUSE if key_of(street) in listed else NO_STREET}
            if status in ("outage", "no_outage", "no_subqueue"):
                name = "з підчергою, ще не на мапі" if queue else "відповідь без підчерги"
                left_out[name] = left_out.get(name, 0) + 1
            elif status == "emergency_outage":
                entry["known"] = "скрипт: аварійне відключення, підчергу не показали"
                later.append(entry)
            else:
                entry["known"] = {"": "скрипт ще не питав", "not_found": "скрипт: не знайшов",
                                  "error": "скрипт: помилка"}.get(status, "скрипт: " + status)
                todo.append(entry)
    coloured = on_colour(elements, "vinnytsia")
    return (without_coloured(group(todo), coloured), without_coloured(group(later), coloured),
            left_out)
