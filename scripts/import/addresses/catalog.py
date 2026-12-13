"""Build LOE's Lviv streets and houses from PDF rows. Pure logic.

Rows are [subqueue, settlement, street, "house, house"] as written by pdf_rows.py.
"""
import hashlib
import re
from collections import Counter

from addresses.houses import parse_house_list
from addresses.streets import key_of

CITY = "Львів"
SUBQUEUE = re.compile(r"[1-6]\.[12]")


class Street:
    def __init__(self, key):
        self.key = key
        self.names = Counter()
        self.houses = {}  # house key -> {"display": str, "subqueues": set}
        self.osm_words = set()

    @property
    def name(self):
        """The most common spelling; ties go to the alphabetically first."""
        return min(self.names, key=lambda n: (-self.names[n], n))

    def search(self):
        return " ".join(sorted(set(self.key[1]) | self.osm_words))


class Catalog:
    def __init__(self):
        self.streets = {}  # key -> Street
        self.skipped = Counter()  # house entries that are not houses
        self.rows = 0

    def add_row(self, subqueue, settlement, street_name, houses):
        if settlement.strip() != CITY or not SUBQUEUE.fullmatch(subqueue):
            return
        key = key_of(street_name)
        if not key[1]:
            self.skipped[street_name] += 1
            return
        self.rows += 1
        street = self.streets.setdefault(key, Street(key))
        street.names[" ".join(street_name.split())] += 1
        parsed, skipped = parse_house_list(houses)
        self.skipped.update(skipped)
        for display, house in parsed:
            entry = street.houses.setdefault(house, {"display": display, "subqueues": set()})
            entry["subqueues"].add(subqueue)

    def ordered(self):
        """Streets in a stable order."""
        return [self.streets[k] for k in sorted(self.streets, key=lambda k: (k[1], k[0]))]

    def house_count(self):
        return sum(len(s.houses) for s in self.streets.values())


def street_id(key):
    """Id derived from the street's identity, so it survives a new PDF."""
    text = f"{key[0]}|{' '.join(key[1])}"
    return int(hashlib.sha1(text.encode("utf-8")).hexdigest()[:7], 16) or 1  # 9 digits at most, as the API accepts


def build_catalog(rows):
    catalog = Catalog()
    for row in rows:
        if len(row) == 4:
            catalog.add_row(*row)
    return catalog
