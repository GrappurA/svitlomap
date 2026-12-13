"""Parse house numbers from LOE's PDF lists and OSM tags into house keys. Pure logic.

LOE lists join entries with ", ". Inside one entry a bare comma or dot adds letters or numbers
to the same building ("9Б,В" is 9Б and 9В; "28,28А" is 28 and 28А). A range "45-47" names a
building or a span; only its two named ends are kept, never the numbers in between.
"""
import re

from common.address_key import house_key

_LETTER = "А-ЩЬЮЯҐЄІЇа-щьюяґєіїA-Za-z"
# A valid key: number, optional letter with optional digits, optional "/number[letter]".
_KEY = re.compile(r"[1-9]\d{0,3}(?:[А-ЩЬЮЯҐЄІЇ]\d?)?(?:/[1-9]\d{0,2}[А-ЩЬЮЯҐЄІЇ]?)?")
_PART = rf"\d+(?:\s*-?\s*[{_LETTER}](?![{_LETTER}]))?"
_RANGE = re.compile(rf"({_PART})\s*-\s*({_PART})")
_LETTER_ONLY = re.compile(rf"[{_LETTER}]")
_LETTER_DOTS = re.compile(rf"\d+\s*-?\s*[{_LETTER}]\.[{_LETTER}]")  # "16Б.В" is 16Б and 16В


def key_of(text):
    """House key for one house, or None if it is not a plain house number."""
    if re.search(r"\d\s*-\s*\d", text):
        return None  # "355-3" would collapse to "3553"
    key = house_key(text.strip())
    return key if _KEY.fullmatch(key) else None


def _number(key):
    return int(re.match(r"\d+", key).group())


def _range_ends(text):
    """Keys of both ends of "45-47" or "21-21А"; None if not a forward range."""
    match = _RANGE.fullmatch(text.strip())
    if not match:
        return None
    first, last = key_of(match.group(1)), key_of(match.group(2))
    if not first or not last or "/" in first + last or _number(last) < _number(first):
        return None
    return [first, last]


def _entry_keys(entry):
    """Keys for one LOE list entry, or [] if it is not a house we can read safely."""
    entry = entry.strip()
    if not entry:
        return []
    ends = _range_ends(entry)
    if ends:
        return ends
    if "," in entry:
        pieces = entry.split(",")
    elif _LETTER_DOTS.fullmatch(entry):
        pieces = entry.split(".")
    else:
        pieces = [entry]
    first = key_of(pieces[0])
    if not first:
        return []
    keys = [first]
    for piece in pieces[1:]:
        piece = piece.strip()
        if _LETTER_ONLY.fullmatch(piece):
            piece = re.match(r"\d+", first).group() + piece
        key = key_of(piece)
        if not key:
            return []
        keys.append(key)
    return keys


def parse_house_list(text):
    """LOE house cell -> (list of (display, key), list of entries skipped)."""
    houses, skipped = [], []
    for entry in re.split(r",\s+|;", text):
        keys = _entry_keys(entry)
        if not keys and entry.strip():
            skipped.append(entry.strip())
        for key in keys:
            houses.append((display_of(key), key))
    return houses, skipped


def display_of(key):
    """Display form in LOE's style: "39-Б", "15/2"."""
    return re.sub(r"^(\d+)([А-ЩЬЮЯҐЄІЇ])", r"\1-\2", key)


def osm_house_keys(housenumber):
    """Keys for an OSM addr:housenumber. "53;55" and "29, 29а" give both; ranges their ends."""
    keys = []
    for part in re.split(r"[;,]", housenumber):
        part = part.strip()
        if not part:
            continue
        ends = _range_ends(part)
        found = ends or ([key_of(part)] if key_of(part) else [])
        if not found:
            return []
        keys.extend(found)
    return keys
