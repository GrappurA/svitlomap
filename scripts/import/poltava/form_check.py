"""Ask the company's address form about 60 random buildings of the finished map: how often is it wrong?

    ./.venv/Scripts/python -I -X utf8 scripts/import/poltava/form_check.py

Only buildings of Полтава with one підчерга, 1.5 s between requests (lookup_sample.py). A check, never
a source: no answer changes the map. Writes data/poltava/lookup/check.json.
"""
import json
import random
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))

from addresses.houses import display_of, key_of as house_of  # noqa: E402
from addresses.streets import key_of  # noqa: E402
from poltava.config import CITY  # noqa: E402
from poltava.lookup_sample import DATA, houses_of, subqueue_of  # noqa: E402
from poltava.official import official_streets  # noqa: E402

SIZE = 60


def main():
    streets = official_streets(json.loads((DATA / "lookup" / "streets.json").read_text(encoding="utf-8")))
    checks = json.loads((DATA / "shipped.json").read_text(encoding="utf-8"))
    pool = [c for c in checks if c["settlement"] == "Полтава" and key_of(c["street"]) in streets]
    print(f"{CITY}: {len(checks)} coloured, {len(pool)} on a street the form has")
    out = []
    for c in random.Random(20261223).sample(pool, len(pool)):
        if len(out) == SIZE:
            break
        street_id, _ = streets[key_of(c["street"])]
        house = next((h for h in houses_of(street_id) if house_of(h) == house_of(c["house"])), None)
        if house is None or not house_of(c["house"]):
            continue
        answer = subqueue_of(street_id, house)
        if answer is None:
            continue
        out.append({**c, "form": answer})
        if answer != c["subqueue"]:
            print("differs:", c["street"], display_of(house_of(c["house"])), c["subqueue"], c["rule"], "form", answer, flush=True)
    print(Counter((o["rule"], o["form"] == o["subqueue"]) for o in out))
    (DATA / "lookup" / "check.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
