"""Decide whether two entries are the same place (logic from the Phase 0 spike)."""
import math
import re
from difflib import SequenceMatcher

_CYRILLIC = "абвгґдеєжзиіїйклмнопрстуфхцчшщьюя"
_LATIN = ["a", "b", "v", "h", "g", "d", "e", "ie", "zh", "z", "y", "i", "i", "i", "k", "l",
          "m", "n", "o", "p", "r", "s", "t", "u", "f", "kh", "ts", "ch", "sh", "shch", "", "iu", "ia"]
_TABLE = str.maketrans(dict(zip(_CYRILLIC, _LATIN)))
_GENERIC = r"\b(cafe|coffee|kafe|kava|restoran|restaurant|bar|pab|pub|pizza|pitsa|house|lviv)\b"

SAME_SPOT_METRES = 25
SAME_NAME_METRES = 150


def simple_name(name):
    name = re.sub(r"[^\w\s]", " ", (name or "").lower().translate(_TABLE))
    stripped = re.sub(_GENERIC, " ", name)
    return "".join((stripped if stripped.strip() else name).split())


def metres(a, b):
    """Distance between two (lon, lat) points; good enough within a city."""
    dx = (a[0] - b[0]) * 111_320 * math.cos(math.radians(a[1]))
    dy = (a[1] - b[1]) * 110_540
    return math.hypot(dx, dy)


def similar(a, b):
    if not a or not b:
        return False
    return a in b or b in a or SequenceMatcher(None, a, b).ratio() >= 0.7


def same_place(a, b):
    """a and b are (position, set of simple names)."""
    distance = metres(a[0], b[0])
    if distance <= SAME_SPOT_METRES:
        return True
    return distance <= SAME_NAME_METRES and any(similar(x, y) for x in a[1] for y in b[1])
