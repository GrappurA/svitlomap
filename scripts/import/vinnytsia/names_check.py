"""Keep only the VOE answers that VOE gave for the very address asked. Pure logic.

The lookup script takes the closest street and house when it finds no exact one, so an answer may
belong to another address. The names file holds VOE's own street and house name for each address
asked. An answer passes only if both are the same by key (street type, ordinal and words; house
number, letter and fraction). A street VOE spells differently passes only through `pairs`.
"""
from collections import namedtuple

from addresses.houses import key_of as house_key
from addresses.streets import key_of as street_key
from vinnytsia.name_pairs import PAIRS  # noqa: F401  (used by the callers of check)

NAMES_COLUMNS = {"city", "street", "house", "city_label", "street_label", "house_label", "error"}
CITY_LABEL = "м.Вінниця "

Refused = namedtuple("Refused", "row reason names")


def address(row):
    return row["city"], row["street"], row["house"]


def read_names(rows):
    """{address: names row} of the lookups that succeeded. Raises ValueError if two disagree."""
    names = {}
    for row in rows:
        lacking = NAMES_COLUMNS - set(row)
        if lacking:
            raise ValueError(f"names file: no column {', '.join(sorted(lacking))}")
        if row["error"]:
            continue
        known = names.setdefault(address(row), row)
        if known != row:
            raise ValueError(f"names file: {' '.join(address(row))} has two different names")
    return names


def reason_to_refuse(row, names, pairs=frozenset()):
    """None if VOE answered for this very address, else why not."""
    if names is None:
        return "not checked"
    if not names["city_label"].startswith(CITY_LABEL):
        return "town"
    asked, given = row["street"], names["street_label"]
    street = street_key(asked) == street_key(given) or (asked, given) in pairs
    number = house_key(row["house"])
    house = number is not None and number == house_key(names["house_label"])
    if street and house:
        return None
    return "house" if street else "street" if house else "street and house"


def check(rows, names, pairs=frozenset()):
    """(rows that pass, [Refused]) of the rows that hold a підчерга; the others say nothing."""
    passed, refused = [], []
    for row in rows:
        if not (row["queue"] or "").strip():
            continue
        found = names.get(address(row))
        reason = reason_to_refuse(row, found, pairs)
        if reason is None:
            passed.append(row)
        else:
            refused.append(Refused(row, reason, found))
    return passed, refused
