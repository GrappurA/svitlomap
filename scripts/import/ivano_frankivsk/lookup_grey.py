"""Ask the company's address form about every grey address of Івано-Франківськ's map.

    ./.venv/Scripts/python -I -X utf8 scripts/import/ivano_frankivsk/lookup_grey.py [--export]

Writes data/ivano-frankivsk/lookup/grey.json (the addresses the PDFs leave grey) and fills raw/
(form.py). Safe to stop and run again. --export only writes the list, without asking.
"""
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))

from citylist.colour import colour  # noqa: E402
from ivano_frankivsk.form import Blocked, Form  # noqa: E402
from ivano_frankivsk.run import IN, form_results, load  # noqa: E402
from poltava.grey import grey_addresses  # noqa: E402

LOOKUP = IN / "lookup"


def main(argv):
    items, _, former, matched, _, about = load()
    colour(items, matched)
    addresses = grey_addresses(items, matched, former)
    LOOKUP.mkdir(parents=True, exist_ok=True)
    (LOOKUP / "grey.json").write_text(json.dumps(addresses, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"grey: {len(addresses)} addresses, "
          f"{len({b for a in addresses for b in a['buildings']})} buildings", flush=True)
    if "--export" in argv:
        return
    form, tally = Form(LOOKUP / "raw", online=True), Counter()
    try:
        for number, result in enumerate(form_results(addresses, former, about, form), 1):
            tally[result["status"]] += 1
            if number % 50 == 0 or number == len(addresses):
                print(f"{number}/{len(addresses)}, {form.asked} requests, {dict(tally)}", flush=True)
    except Blocked as stop:
        print(f"STOPPED: {stop}", flush=True)
        raise SystemExit(2)


if __name__ == "__main__":
    main(sys.argv[1:])
