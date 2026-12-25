"""Вінниця, round 6: grey houses on streets VOE writes in another way (name_pairs.py). No network.

    ./.venv/Scripts/python -X utf8 scripts/grey_houses/vinnytsia_round6.py

Reads the build in data/vinnytsia-rounds-1-4/ and OSM's outlines. Writes docs/grey-houses/vinnytsia-round6/grey.csv in
the columns the lookup script reads, with VOE's name in voe_street. Left out: houses whose earlier answer passes once
the pairs are known (the next build colours them). The last rows ask houses of 5.2 again, see «Round 5» in the plan.
"""
import csv
from collections import Counter

from lists import DATA, ROOT, house_key, key_of, natural, read_json

from vinnytsia.area import STRYZHAVKA, VINNYTSIA, boundary
from vinnytsia.city import address_of
from vinnytsia.colour import town_outlines
from vinnytsia.name_pairs import PAIRS
from vinnytsia.names_check import address, check, read_names
from vinnytsia.rounds import join

BUILD = DATA / "vinnytsia-rounds-1-4"
OUT = ROOT / "docs" / "grey-houses" / "vinnytsia-round6"
CITY = "Вінниця"
CONTROL_5_2 = [("вулиця Ґрохольських", "2", "вулиця Ґрохольських"),  # 5.2 in the morning of 2026-12-25
               ("1-й Болгарський провулок", "17", "провулок 1-й Болгарський"),  # these three: no cut at 14:28 that day
               ("Болгарська вулиця", "42-А", "вулиця Болгарська"),
               ("вулиця Романа Шухевича", "22", "вулиця Романа Шухевича")]


def read(name):
    with (BUILD / "inputs" / name).open(encoding="utf-8-sig", newline="") as lines:
        return list(csv.DictReader(lines))


def earlier_answers():
    """The rounds joined as the import does it, with the pairs."""
    names = read_names(read("voe-names.csv"))
    rounds = [check([r for r in read("voe-answers-live.csv") if r["queue"].strip()], names, PAIRS)[0]]
    for number in (1, 2, 3, 4):
        rows = read(f"voe-results-{number}.csv")
        own = names if number < 3 else read_names([r for r in rows if r["street_label"] and r["house_label"]])
        rounds.append(check(rows, own, PAIRS)[0])
    return join(*rounds)


def grey_houses():
    """{(street, house key): (house as written, buildings)} of the grey outlines on the streets in PAIRS."""
    bounds = read_json(DATA / "vinnytsia" / "osm-boundaries.json")["elements"]
    elements = read_json(DATA / "vinnytsia" / "osm-buildings.json")["elements"]
    in_city, _ = town_outlines(elements, boundary(bounds, VINNYTSIA), boundary(bounds, STRYZHAVKA))
    coloured = {f["id"] for f in read_json(BUILD / "out" / "buildings.geojson")["features"] if f["properties"].get("q")}
    asked = {key_of(street): street for street, _ in PAIRS}
    found = {}
    for element, _, _ in in_city:
        place = address_of(element)
        if not place or element["id"] in coloured or key_of(place[0]) not in asked:
            continue
        slot = (asked[key_of(place[0])], house_key(place[1]))
        house, count = found.get(slot, (place[1].strip(), 0))
        found[slot] = (house, count + 1)
    return found


def main():
    joined, spelled = earlier_answers(), dict(PAIRS)
    known = {(a[1], house_key(a[2])) for a in joined.kept}
    held = {(a[1], house_key(a[2])): row["queue"] for a, (row, _) in joined.held.items()}
    grey, rows, ready = grey_houses(), [], 0
    for slot, (house, count) in grey.items():
        if slot in known:
            ready += count
        else:
            rows.append((slot[0], house, f"held {held[slot]}" if slot in held else "name", spelled[slot[0]], count))
    rows.sort(key=lambda r: (key_of(r[0]), natural(r[1])))
    OUT.mkdir(parents=True, exist_ok=True)
    with (OUT / "grey.csv").open("w", encoding="utf-8-sig", newline="") as out:
        csv.writer(out).writerows([["town", "street", "house", "why", "voe_street"],
                                   *([CITY, *r[:4]] for r in rows),
                                   *([CITY, s, h, "check 5.2", v] for s, h, v in CONTROL_5_2)])
    print(f"grey on these streets: {sum(n for _, n in grey.values())} buildings; already answered: {ready}; "
          f"to ask: {len(rows)} houses, {sum(r[4] for r in rows)} buildings; {len(CONTROL_5_2)} checks of 5.2")
    print(Counter(r[2] for r in rows).most_common(), Counter(r[0] for r in rows).most_common(30))
    print("answers used by the import:", len(joined.kept), "held:", len(joined.held))


if __name__ == "__main__":
    main()
