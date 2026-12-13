"""Entries of the static data/out/streets.json (SearchStreet). Pure logic."""
from addresses.seed import STREET_COLUMNS, street_rows

_ALPHABET = "абвгґдеєжзиіїйклмнопрстуфхцчшщьюя"
_RANK = {letter: 0x430 + index for index, letter in enumerate(_ALPHABET)}


def sort_key(name):
    """Ukrainian alphabetical order; plain code points would put Є, І, Ї and Ґ last."""
    return [_RANK.get(char, ord(char)) for char in name.lower()]


def search_streets(streets):
    """The streets table's rows as dicts, ordered by name."""
    entries = [dict(zip(STREET_COLUMNS, row)) for row in street_rows(streets)]
    return sorted(entries, key=lambda e: (sort_key(e["name"]), e["type"], e["id"]))
