"""Ask the company's address form about every grey address of Полтава's map.

    ./.venv/Scripts/python -I -X utf8 scripts/import/poltava/lookup_grey.py [--export] [--limit N]

Writes data/poltava/lookup/grey.json (the addresses the PDF leaves grey) and fills raw/ (form.py).
Safe to stop and run again. --export only writes the list; --limit stops after N addresses, taken
evenly across the list.
"""
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))

from poltava.answers import resolve  # noqa: E402
from poltava.form import Blocked, Form  # noqa: E402
from poltava.grey import grey_addresses  # noqa: E402
from poltava.pipeline import LAYERS, SHIPPED, coloured, matched_streets  # noqa: E402
from poltava.run import IN, load  # noqa: E402
from poltava.sources import form_indexes  # noqa: E402

LOOKUP = IN / "lookup"


def export():
    items, names, former, rows, doubts = load()
    plans, _, found = matched_streets(rows, doubts, names, former)
    _, shipped = coloured(items, plans, found, LAYERS[SHIPPED])
    addresses = grey_addresses(items, shipped, former)
    (LOOKUP / "grey.json").write_text(json.dumps(addresses, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"grey: {len(addresses)} addresses, "
          f"{len({b for a in addresses for b in a['buildings']})} buildings")
    return addresses


def main(argv):
    addresses = export()
    if "--export" in argv:
        return
    if "--limit" in argv:
        limit = int(argv[argv.index("--limit") + 1])
        addresses = addresses[::max(1, len(addresses) // limit)][:limit]
    indexes, form, tally = form_indexes(LOOKUP), Form(LOOKUP / "raw", online=True), Counter()
    try:
        for number, address in enumerate(addresses, 1):
            city_id, index = indexes.get(address["settlement"], (None, None))
            result = resolve(address, index, lambda street: form.houses(city_id, street),
                             lambda street, house: form.answer(city_id, street, house))
            tally[result["status"]] += 1
            if number % 100 == 0 or number == len(addresses):
                print(f"{number}/{len(addresses)}, {form.asked} requests, {dict(tally)}", flush=True)
    except Blocked as stop:
        print(f"STOPPED: {stop}", flush=True)
        raise SystemExit(2)


if __name__ == "__main__":
    main(sys.argv[1:])
