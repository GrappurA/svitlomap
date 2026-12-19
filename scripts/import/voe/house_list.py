"""VOE house lists («1,6-17,15а,19-27») and whether an OSM house number is in one. Pure logic.

Unlike LOE's PDF, a VOE range is a span: «1-33» is every house from 1 to 33, both sides of the
street, with their letters and fractions («15а», «5/22»). A plain entry («15») is that house
only; «15а» is not «15». A backwards range («61-5») is read as its two ends.
"""
import re
from dataclasses import dataclass, field

from common.address_key import house_key

_HOUSE = r"\d+[^\W\d_]?(?:/\d+[^\W\d_]?)?"
_ENTRY = re.compile(rf"({_HOUSE})(?:\s*-\s*({_HOUSE}))?")


def number_of(key):
    return int(re.match(r"\d+", key).group())


@dataclass
class HouseList:
    exact: set = field(default_factory=set)     # house keys
    ranges: list = field(default_factory=list)  # (first number, last number)

    def has(self, key):
        if key in self.exact:
            return True
        number = number_of(key)
        return any(first <= number <= last for first, last in self.ranges)

    def add(self, other):
        self.exact |= other.exact
        self.ranges += other.ranges


def parse_houses(text):
    """HouseList of a VOE list; numbers are uppercased house keys («15А», «5/22»)."""
    houses = HouseList()
    for first, last in _ENTRY.findall(text or ""):
        first_key = house_key(first)
        if not last:
            houses.exact.add(first_key)
            continue
        last_key = house_key(last)
        low, high = number_of(first_key), number_of(last_key)
        if high > low:
            houses.ranges.append((low, high))
            houses.exact |= {first_key, last_key}
        else:
            houses.exact |= {first_key, last_key}
    return houses
