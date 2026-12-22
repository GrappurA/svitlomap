"""Every grey building LOE's site can be asked about -> docs/grey-houses/loe-all.csv. No network.

Unlike lviv.csv it also has addresses only the city register knows, and each row carries the ids
of its map buildings, so an answer colours exactly those. It never overwrites an existing file.

Run from the project root:
    ./.venv/Scripts/python -X utf8 scripts/grey_houses/all_loe.py
"""
import csv
from collections import defaultdict
from math import cos, hypot, radians

from lists import DATA, OUT, grey_ids, house_key, key_of, natural, read_json

from addresses.aliases import ALIASES
from addresses.buildings import address_of, match_building, ring_of
from addresses.catalog import build_catalog
from addresses.register import read_register
from addresses.register_match import place_points
from addresses.streets import StreetMatcher
from addresses.town import centre, outside_lviv
from from_lviv import known_answer, saved_answers
from addresses.houses import osm_house_keys

COLUMNS = ["№", "місто", "вулиця на сайті", "будинок", "вулиця на мапі", "черговість",
           "увага", "будівель", "id будівель", "ваша відповідь"]
FAR_M = 150
# Register or map name -> LOE's site name: the same name with the first name written out, or ґ / г.
SITE_ALIASES = {
    "вулиця Ю. Руфа": "Юрія Руфа", "проспект Святого Івана Павла II": "Святого Івана Павла ІІ",
    "вулиця М. Скорика": "Скорика Мирослава", "Ґрюнвальдська вулиця": "Грюнвальдська",
    "вулиця І. Федоровича": "Федоровича Івана", "вулиця В. Веливока": "Владислава Веливока",
    "вулиця І. Калинець": "Ірини Калинець", "вулиця І. Білозіра": "Ігоря Білозіра",
    "вулиця А. Лупиноса": "Анатолія Лупиноса", "вулиця Б. Гаврилишина": "Богдана Гаврилишина",
    'вулиця Т. Бобанича "Хаммера"': "Тараса Бобанича “Хаммера“",
    "вулиця П. Думанського": "Павла Думанського", "вулиця С. Яблонської": "Софії Яблонської",
    "вулиця Л. Романківа": "Любомира Романківа", "вулиця Л. Лук'яненка": "Левка Лук’яненка",
    "вулиця Є. Лисика": "Лисика Євгена", "вулиця Е. Миська": "Еммануїла Миська",
    "вулиця Академіка І. Юхновського": "Ігоря Юхновського академіка",
    "вулиця К. Звіринського": "Звіринського Карла", "вулиця Р. Лемкіна": "Лемкіна Рафаеля",
    "вулиця Н. Мудрої": "Надії Мудрої",
}


def site_streets():
    """{street key: every spelling on LOE's site}."""
    spelled = defaultdict(list)
    for street in read_json(DATA / "loe-saved" / "streets.json"):
        if key_of(street["name"])[1]:
            spelled[key_of(street["name"])].append(street["name"])
    return spelled


def far_apart(points):
    lat0 = points[0][0]
    return any(hypot((a - lat0) * 111_320, (b - points[0][1]) * 111_320 * cos(radians(lat0))) > FAR_M
               for a, b in points)


def lviv(elements, outside, grey, rows):
    """([entry], [(id, street, house) whose street the site does not list], ids already answered)."""
    ours = [e for e in elements if e["id"] not in outside]
    own = {e["id"]: a for e in ours if (a := address_of(e))}
    register = read_register(DATA / "register.csv")
    placed = place_points([r[2:] for r in register],
                          [(e["id"], ring) for e in ours if (ring := ring_of(e))], set(own))
    names = sorted({a[0] for a in own.values()} | {r[0] for r in register})
    site, catalog = site_streets(), build_catalog(rows)
    site_names = [n for group in site.values() for n in group]
    usable = {k: v for k, v in ALIASES.items() if key_of(v) in site} | SITE_ALIASES
    site_of = StreetMatcher(site_names).match_all(names, usable)
    pdf_of = StreetMatcher([n for s in catalog.streets.values() for n in s.names]).match_all(
        names, ALIASES)
    answers = saved_answers()[1]
    entries, unlisted, answered = [], [], set()
    for element in ours:
        i = element["id"]
        if i not in grey:
            continue
        addresses = [own[i]] if i in own else []
        addresses += [register[n][:2] for n in placed.get(i, ())]
        for street, house in addresses:
            key = site_of[street]
            if key is None:
                unlisted.append((i, street, house))
            elif known_answer(answers.get(key), osm_house_keys(house)):
                answered.add(i)
            else:
                reason = match_building((street, house), pdf_of, catalog).reason
                both = site[key] + (site.get(pdf_of[street], []) if pdf_of[street] != key else [])
                entries.append(("Львів", " або ".join(both), key, street, house, reason, i))
    return entries, unlisted, answered


def sokilnyky(elements, outside, grey, rows):
    """Houses tagged Сокільники that the PDF does not have; the others need no lookup."""
    town = "Сокільники"
    catalog = build_catalog(rows, town)
    tagged = []
    for e in elements:
        tags = e.get("tags") or {}
        if (e["id"] in outside and e["id"] in grey and (tags.get("addr:city") or "").strip() == town
                and tags.get("addr:street") and tags.get("addr:housenumber")):
            tagged.append((e["id"], tags["addr:street"].strip(), tags["addr:housenumber"].strip()))
    names = StreetMatcher([n for s in catalog.streets.values() for n in s.names]).match_all(
        {t[1] for t in tagged})
    out = []
    for i, street, house in tagged:
        match = match_building((street, house), names, catalog)
        if match.reason in ("house", "number"):
            name = min(match.street.names, key=lambda n: (-match.street.names[n], n))
            out.append((town, name, names[street], street, house, match.reason, i))
    return out


def rows_of(entries, centres):
    grouped, streets_of = {}, defaultdict(set)
    for town, site, key, street, house, reason, i in entries:
        row = grouped.setdefault((town, key, house_key(house)), {
            "town": town, "site": site, "house": house, "street": street, "ids": set(),
            "first": reason == "street", "odd": reason == "number" or not osm_house_keys(house)})
        row["ids"].add(i)
        streets_of[i].add((town, key, house_key(house)))
    for slot, row in grouped.items():
        notes = []
        if row["odd"]:
            notes.append("незвичний номер")
        if far_apart([centres[i] for i in sorted(row["ids"])]):
            notes.append("будівлі далеко одна від одної")
        if any(len(streets_of[i]) > 1 for i in row["ids"]):
            notes.append("будівля має кілька адрес")
        row["notes"] = "; ".join(notes)
    size = defaultdict(int)
    for row in grouped.values():
        size[(row["town"], row["site"])] += 1
    return sorted(grouped.values(), key=lambda r: (
        r["town"] != "Львів", not r["first"], -size[(r["town"], r["site"])], r["site"],
        natural(r["house"])))


def main():
    elements, rows = read_json(DATA / "buildings.json")["elements"], read_json(DATA / "gpv_rows.json")
    outside, grey = outside_lviv(elements), grey_ids()
    entries, unlisted, answered = lviv(elements, outside, grey, rows)
    table = rows_of(entries + sokilnyky(elements, outside, grey, rows),
                    {e["id"]: centre(e) for e in elements})
    with (OUT / "loe-all.csv").open("x", encoding="utf-8-sig", newline="") as handle:
        out = csv.writer(handle)
        out.writerow(COLUMNS)
        for n, r in enumerate(table, 1):
            out.writerow([n, r["town"], r["site"], r["house"], r["street"],
                          1 if r["first"] else 2, r["notes"], len(r["ids"]),
                          " ".join(map(str, sorted(r["ids"]))), ""])
    covered = {i for r in table for i in r["ids"]}
    print(f"{len(table)} addresses, {len(covered)} buildings, "
          f"{len({(r['town'], r['site']) for r in table})} streets")
    print("street not on the site, buildings:", len({u[0] for u in unlisted} - covered))
    print("only already answered, buildings:", len(answered - covered))


if __name__ == "__main__":
    main()
