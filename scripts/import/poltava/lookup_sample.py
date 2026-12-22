"""Ask the company's public address form about a small random sample, to test how the list is meant.

    ./.venv/Scripts/python -I -X utf8 scripts/import/poltava/lookup_sample.py

The form on poe.pl.ua needs no login. This is a check of rules, never a source of підчерги for the map:
about 190 requests, one at a time, 1.5 s apart. Answers go to data/poltava/lookup/sample.json.
"""
import json
import random
import subprocess
import sys
import time
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))

from addresses.houses import key_of as house_of  # noqa: E402
from poltava.official import fits, official_streets  # noqa: E402

DATA = ROOT / "data" / "poltava"
FORM = "https://www.poe.pl.ua/customs/"
CITY_ID, FILIAL = "11389", "123"
SIZES = {"whole": 45, "whole_conflict": 15, "named": 20, "unnamed": 15}


def ask(page, question):
    time.sleep(1.5)
    answer = subprocess.run(["curl", "-s", "-m", "30", "--data-urlencode",
                             "disconn=" + json.dumps(question), FORM + page], capture_output=True)
    return json.loads(answer.stdout.decode("utf-8"))


def houses_of(street_id):
    return [i["instance_name"] for i in ask("search-disconnection-cabinet.php", {
        "operation_type": "building", "filial_id": FILIAL, "city_id": CITY_ID, "street_id": str(street_id)})]


def subqueue_of(street_id, house):
    found = ask("disconnectinforesult-cabinet.php",
                {"cityid": CITY_ID, "streerid": str(street_id), "house": house})
    item = found[0] if found else {}
    return f"{item['gp_qnum_1']}.{item['gp_qnum_2']}" if item.get("gp_qnum_1") else None


def listed(data, streets):
    """{official key: {"whole": {q}, "houses": {house: {q}}}} for names that fit one street only."""
    out = defaultdict(lambda: {"whole": set(), "houses": defaultdict(set)})
    for part in ("houses", "ranges", "whole_streets"):
        for item in data[part]:
            if item["settlement"] != "Полтава":
                continue
            keys = [k for k in fits(item["street"], streets) if item["type"] in (None, k[0])]
            if len(keys) != 1:
                continue
            for house in [item[f] for f in ("house", "from", "to") if f in item]:
                out[keys[0]]["houses"][house].add(item["subqueue"])
            if part == "whole_streets":
                out[keys[0]]["whole"].add(item["subqueue"])
    return out


def main():
    streets = official_streets(json.loads((DATA / "lookup" / "streets.json").read_text(encoding="utf-8")))
    streets_listed = listed(json.loads((DATA / "list.json").read_text(encoding="utf-8")), streets)
    pools = {name: [] for name in SIZES}
    for key, own in sorted(streets_listed.items()):
        beside = {q for found in own["houses"].values() for q in found}
        if len(own["whole"]) == 1:
            pools["whole_conflict" if beside - own["whole"] else "whole"].append(key)
        if beside:
            pools["named"].append(key)
        if beside and not own["whole"]:
            pools["unnamed"].append(key)
    print({name: len(pool) for name, pool in pools.items()}, flush=True)
    rng, out = random.Random(20261222), []
    for name, size in SIZES.items():
        for key in rng.sample(pools[name], min(size, len(pools[name]))):
            own, (street_id, official) = streets_listed[key], streets[key]
            houses = [h for h in houses_of(street_id) if house_of(h)]
            houses = [h for h in houses if (house_of(h) in own["houses"]) == (name == "named")]
            if not houses:
                continue
            house = rng.choice(houses)
            said = own["houses"][house_of(house)] if name == "named" else \
                own["whole"] or {q for found in own["houses"].values() for q in found}
            answer = subqueue_of(street_id, house)
            out.append({"kind": name, "street": official, "house": house, "list": sorted(said), "form": answer})
            print(name, official, house, sorted(said), answer, flush=True)
    (DATA / "lookup" / "sample.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
