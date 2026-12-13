"""Check parsed PDF rows against saved LOE lookups and OSM addresses. No network.

Usage: python -I check.py <rows.json> <buildings.json> <cache dir of saved lookups>
"""
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "address-match"))
from match import find_street, house_key, street_words  # noqa: E402


def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def main():
    rows, elements, cache = load(sys.argv[1]), load(sys.argv[2])["elements"], Path(sys.argv[3])

    pdf = defaultdict(lambda: defaultdict(set))  # street words -> house -> subqueues
    for queue, settlement, street, houses in rows:
        if settlement == "Львів":
            for number in re.split(r"[,;]", houses):
                if house_key(number):
                    pdf[street_words(street)][house_key(number.strip(". "))].add(queue)
    names = [(words, words) for words in pdf]
    print(f"Lviv streets in PDF: {len(pdf)}, addresses: {sum(map(len, pdf.values()))}")

    by_street = defaultdict(list)
    for element in elements:
        tags = element.get("tags", {})
        if tags.get("addr:street") and tags.get("addr:housenumber"):
            by_street[tags["addr:street"]].append(tags["addr:housenumber"])
    totals = Counter()
    for name, numbers in by_street.items():
        houses = pdf.get(find_street(name, names), {})
        for number in numbers:
            found = houses.get(house_key(number))
            totals["none" if not found else "one" if len(found) == 1 else "mixed"] += 1
    addressed = sum(totals.values())
    print(f"OSM addressed buildings: {addressed}")
    for key in ("one", "mixed", "none"):
        print(f"  {key}: {totals[key]} ({totals[key] / addressed:.1%})")

    streets = load(cache / "streets.json")
    agree = Counter()
    for street in streets:
        saved = cache / f"street-{street['id']}.json"
        if not saved.exists():
            continue
        houses = pdf.get(street_words(street["name"]), {})
        for record in load(saved):
            queue = record.get("chergGpv") or ""
            found = houses.get(house_key(record["buildingName"]))
            if found and re.fullmatch(r"[1-6]\.[12]", queue):
                agree["same" if queue in found else "different"] += 1
    total = sum(agree.values())
    if total:
        print(f"records also in PDF: {total}, same subqueue as live lookup: {agree['same'] / total:.1%}")


if __name__ == "__main__":
    main()
