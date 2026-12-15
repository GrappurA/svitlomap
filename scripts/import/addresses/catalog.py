"""Build LOE's streets and houses from PDF rows. Pure logic.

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
    def __init__(self, key, village=None):
        self.key = key
        self.village = village  # its name; None in Lviv
        self.names = Counter()
        self.houses = {}  # house key -> {"display": str, "subqueues": set}
        self.osm_words = set()

    @property
    def name(self):
        """The most common spelling; ties go to the alphabetically first."""
        name = min(self.names, key=lambda n: (-self.names[n], n))
        return f"{name} ({self.village})" if self.village else name

    @property
    def id(self):
        return street_id(self.key, self.village)

    def search(self):
        place = set(key_of(self.village)[1]) if self.village else set()
        return " ".join(sorted(set(self.key[1]) | self.osm_words | place))


class Catalog:
    """The streets of one settlement: Lviv, or a village."""

    def __init__(self, village=None):
        self.village = village
        self.streets = {}  # key -> Street
        self.skipped = Counter()  # house entries that are not houses
        self.rows = 0

    def add_row(self, subqueue, settlement, street_name, houses):
        if settlement.strip() != (self.village or CITY) or not SUBQUEUE.fullmatch(subqueue):
            return
        key = key_of(street_name)
        if not key[1]:
            self.skipped[street_name] += 1
            return
        self.rows += 1
        street = self.streets.setdefault(key, Street(key, self.village))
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


def street_id(key, village=None):
    """Id derived from the street's identity, so it survives a new PDF."""
    text = f"{key[0]}|{' '.join(key[1])}" + (f"|{village}" if village else "")
    return int(hashlib.sha1(text.encode("utf-8")).hexdigest()[:7], 16) or 1  # 9 digits at most, as the API accepts


def build_catalog(rows, village=None):
    catalog = Catalog(village)
    for row in rows:
        if len(row) == 4:
            catalog.add_row(*row)
    return catalog
