"""A printed house list -> the house keys it names. Pure logic.

Only what reads as a house is kept: «БН» and «б/н» (no number), garages («2/гараж»), premises
(«12/прим. 1»), plots («27діл») and the like name no building of their own and are left out.
A range («147а-149а») gives its two ends, never the numbers in between.
"""
import re

from addresses.houses import key_of, osm_house_keys
from voe.house_list import HouseList

_LETTER = "А-ЩЬЮЯҐЄІЇа-щьюяґєіїA-Za-z"
_SLASH_LETTER = re.compile(rf"(\d+)\s*/\s*([{_LETTER}])")   # «1/а» is 1а
_QUOTES = re.compile(r"[\"'«»“”„]")
_RANGE = re.compile(rf"(\d+\s*-?\s*[{_LETTER}]?)\s*-\s*(\d+\s*-?\s*[{_LETTER}]?)")


_KORPUS = re.compile(rf"\s*(\d+\s*-?\s*[{_LETTER}]?)\s*,?\s*(?:корпус|корп|к)\s*\.?\s*(\d+)\s*")


def building_keys(number, listed):
    """House keys of an OSM addr:housenumber, given the keys its street lists.

    OSM's «18 к1» (corpus 1 of 18) is the lists' «18/1». A corpus is otherwise part of the house
    number, as for Lviv: it counts as «18» when the street lists no «18/…» at all."""
    match = _KORPUS.fullmatch(number)
    if not match:
        return osm_house_keys(number)
    base = key_of(match.group(1))
    if not base:
        return []
    full = f"{base}/{match.group(2)}"
    if full in listed:
        return [full]
    split = any(key.startswith(base + "/") for key in listed)
    return [full] if split else [base]


def _keys(entry):
    match = _SLASH_LETTER.fullmatch(entry)
    if match:
        entry = match.group(1) + match.group(2)
    match = _RANGE.fullmatch(entry)
    if match:
        ends = [key_of(match.group(1)), key_of(match.group(2))]
        return ends if all(ends) else []
    key = key_of(entry)
    return [key] if key else []


def parse_houses(text):
    """HouseList of one cell. «23-х,ц,ч» is 23Х, 23Ц and 23Ч."""
    houses, lettered = HouseList(), None
    for entry in re.split(r"[,;]", text or ""):
        entry = _QUOTES.sub("", entry).strip().strip(".").strip()
        if lettered and re.fullmatch(rf"[{_LETTER}]", entry):
            keys = [key_of(lettered + entry)]
        else:
            keys = _keys(entry)
            number = re.fullmatch(rf"(\d+)\s*-?\s*[{_LETTER}]", entry)
            lettered = number.group(1) if number else None
        houses.exact.update(k for k in keys if k)
    return houses
