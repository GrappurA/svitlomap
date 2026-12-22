"""Львів: grey addressed buildings, with LOE's saved answers marked."""
from lists import DATA, NO_HOUSE, NO_STREET, grey_ids, group, on_colour, without_coloured, key_of, read_json

from addresses.aliases import ALIASES
from addresses.buildings import address_of, match_building
from addresses.catalog import build_catalog
from addresses.houses import osm_house_keys, parse_house_list
from addresses.streets import StreetMatcher
from addresses.town import outside_lviv

WHY = {"street": NO_STREET, "house": NO_HOUSE, "number": "номер незвично записаний на мапі"}


def saved_answers():
    """({street key: LOE site spelling}, {street key: {house key: {підчерга or «Не входить»}}})."""
    folder = DATA / "loe-saved"
    streets = read_json(folder / "streets.json")
    names = {s["id"]: s["name"] for s in streets}
    spelled = {key_of(n): n for n in names.values()}
    answers = {}
    for path in folder.glob("street-*.json"):
        name = names[int(path.stem.split("-")[1])]
        houses = answers.setdefault(key_of(name), {})
        for record in read_json(path):
            queue = (record.get("chergGpv") or "").strip()
            for _, house in parse_house_list(record.get("buildingName") or "")[0]:
                houses.setdefault(house, set()).update([queue] if queue else [])
    return spelled, answers


def known_answer(answers, keys):
    if answers is None:
        return ""
    if not keys or not all(k in answers for k in keys):
        return "уже питали: такого номера немає на сайті"
    queues = sorted(set().union(*(answers[k] for k in keys)))
    return "уже відомо: " + (", ".join(queues) if queues else "сайт не дав підчерги")


def rows():
    elements = read_json(DATA / "buildings.json")["elements"]
    outside = outside_lviv(elements)
    addresses = {e["id"]: a for e in elements
                 if e["id"] not in outside and (a := address_of(e))}
    catalog = build_catalog(read_json(DATA / "gpv_rows.json"))
    osm_streets = sorted({a[0] for a in addresses.values()})
    matcher = StreetMatcher([n for s in catalog.streets.values() for n in s.names])
    street_of = matcher.match_all(osm_streets, ALIASES)
    spelled, answers = saved_answers()
    site_of = StreetMatcher(list(spelled.values())).match_all(osm_streets)

    grey, entries = grey_ids(), []
    for element_id, (street, house) in addresses.items():
        if element_id not in grey:
            continue
        match = match_building((street, house), street_of, catalog)
        key = street_of.get(street)
        if key not in spelled:
            key = site_of.get(street)
        entries.append({"id": element_id, "town": "Львів", "street": street, "house": house,
                        "why": WHY.get(match.reason, match.reason), "site": spelled.get(key, ""),
                        "known": known_answer(answers.get(key), osm_house_keys(house))})
    return without_coloured(group(entries), on_colour(
        [e for e in elements if e["id"] in addresses]))
