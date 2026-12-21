"""Вінниця + Стрижавка address import: VOE's GPV text + OSM -> buildings, streets, seed, report.

Run from the project root (no network):
    ./.venv/Scripts/python -I -X utf8 scripts/import/vinnytsia/run.py
Reads data/vinnytsia/ (voe-gpv.txt, osm-buildings.json, osm-roads.json, osm-boundaries.json, and
voe-answers.csv if there: VOE's answers for single houses, answers.py).
Writes data/out/vinnytsia/buildings.geojson and streets.json, data/seed/vinnytsia_addresses.sql,
and prints the coverage report. The city register (register.xlsx) is not used.
"""
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))  # -I leaves the import root off the path

from addresses.streets import key_of  # noqa: E402
from common.geo import contains  # noqa: E402
from vinnytsia.answers import add_answers, read_answers  # noqa: E402
from vinnytsia.area import STRYZHAVKA, VINNYTSIA, boundary  # noqa: E402
from vinnytsia.city import street_plans  # noqa: E402
from vinnytsia.colour import colour_city, colour_town, listed_houses, town_outlines  # noqa: E402
from vinnytsia.nearest_road import Metres, NearestStreet  # noqa: E402
from vinnytsia.report import format_report  # noqa: E402
from vinnytsia.seed import assign_ids, search_file, seed_sql, street_entry  # noqa: E402
from vinnytsia.sites import match_sites  # noqa: E402
from vinnytsia.street_match import OsmStreets  # noqa: E402
from vinnytsia.stryzhavka import listed_roads, road_names, street_subqueues  # noqa: E402
from voe.parse import parse  # noqa: E402
from voe.sections import blocks  # noqa: E402

DATA = ROOT / "data"
IN = DATA / "vinnytsia"
OUT = DATA / "out" / "vinnytsia"
LVIV_MAX_ID = 0xFFFFFFF
TOWN = "Стрижавка"


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def lviv_ids():
    path = DATA / "out" / "streets.json"
    return {s["id"] for s in read_json(path)} if path.exists() else set()


def main():
    rows = parse(blocks((IN / "voe-gpv.txt").read_text(encoding="utf-8")))
    bounds = read_json(IN / "osm-boundaries.json")["elements"]
    city, town = boundary(bounds, VINNYTSIA), boundary(bounds, STRYZHAVKA)
    elements = read_json(IN / "osm-buildings.json")["elements"]
    roads = read_json(IN / "osm-roads.json")["elements"]
    in_city, in_town = town_outlines(elements, city, town)

    osm_names = {(e.get("tags") or {}).get("addr:street", "").strip() for e, _, _ in in_city}
    plans, missing = street_plans(rows, OsmStreets(n for n in osm_names if n))
    answers_path, answer_notes = IN / "voe-answers.csv", []
    if answers_path.exists():
        with answers_path.open(encoding="utf-8-sig", newline="") as lines:
            answer_notes = add_answers(plans, read_answers(lines), {key_of(n) for n in osm_names if n})
    named = [(e["id"], (e.get("tags") or {})["name"]) for e, _, _ in in_city
             if (e.get("tags") or {}).get("name")]
    site_subqueues, missed_sites = match_sites(rows, named)

    town_names = road_names(roads, lambda lon, lat: any(contains(r, lon, lat) for r in town))
    town_plan, town_missing = street_subqueues(rows, town_names)
    nearest = NearestStreet(listed_roads(roads, town_plan), Metres(28.48, 49.31))

    identities = {f"vinnytsia|{k[0]}|{' '.join(k[1])}": k for k in plans}
    identities.update({f"stryzhavka|{k[0]}|{' '.join(k[1])}": k for k in town_plan})
    identities.update({f"stryzhavka|voe|{kind}|{name}": (f"{kind} {name}" if kind else name)
                       for name, kind in town_missing})
    ids = assign_ids(identities)
    city_ids = {identities[i]: n for i, n in ids.items() if i.startswith("vinnytsia|")}

    features, houses, cov, spellings = colour_city(in_city, plans, site_subqueues, city_ids)
    features += colour_town(in_town, town_plan, nearest, cov)
    houses.update(listed_houses(plans, city_ids, houses))

    entries = []
    for identity, number in ids.items():
        target = identities[identity]
        if identity.startswith("vinnytsia|"):
            names = spellings.get(target) or Counter({n: 1 for n in osm_names if n and key_of(n) == target})
            entries.append(street_entry(number, min(names, key=lambda n: (-names[n], n))))
        elif identity.startswith("stryzhavka|voe|"):
            entries.append(street_entry(number, target, TOWN))
        else:
            name = min(n for n in town_names if key_of(n) == target)
            entries.append(street_entry(number, name, TOWN))
    entries = search_file(entries)
    used = {e["id"] for e in entries}
    ids_ok = min(used, default=LVIV_MAX_ID + 1) > LVIV_MAX_ID and not used & lviv_ids()

    write_json(OUT / "buildings.geojson", {"type": "FeatureCollection", "features": features})
    write_json(OUT / "streets.json", entries)
    seed_path = DATA / "seed" / "vinnytsia_addresses.sql"
    seed_path.parent.mkdir(parents=True, exist_ok=True)
    seed_path.write_text(seed_sql(entries, houses), encoding="utf-8")

    cov.notes.append(f"VOE rows: {sum(r.area == 'vinnytsia' for r in rows)} Вінниця "
                     f"({sum(r.site is not None for r in rows)} named sites), "
                     f"{sum(r.area == 'stryzhavka' for r in rows)} Стрижавка")
    cov.notes.append(f"streets: {len(plans)} Вінниця matched, {len(town_plan)} Стрижавка matched, "
                     f"{len(town_missing)} Стрижавка unmatched (listed by VOE name); "
                     f"seed houses: {len(houses)} ({sum(1 for v in houses.values() if v[1])} "
                     "with coordinates)")
    cov.notes += answer_notes
    print(format_report(cov, missing, missed_sites, town_missing, ids_ok))
    written = (OUT / "buildings.geojson", OUT / "streets.json", seed_path)
    print("wrote " + ", ".join(str(p.relative_to(ROOT)) for p in written))
    if not ids_ok:
        raise SystemExit("street id collision with Lviv")


if __name__ == "__main__":
    main()
