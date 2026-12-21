"""OSM house numbers of Івано-Франківськ as house keys, and their subqueues. Pure logic.

OSM writes a building block as «18 к38», «18, к.3» or «22А корпус 1»; the PDF as «18/38».
"""
import re

from addresses.houses import osm_house_keys

BLOCK = re.compile(r"\s*,?\s*(?:корпус|корп\.?|к\.?)\s*(\d+)\s*$", re.IGNORECASE)


def house_keys(housenumber):
    return osm_house_keys(BLOCK.sub(r"/\1", housenumber.strip()))


def subqueues_of(keys, streets):
    """(sorted subqueues, reason). Every house of the building must be listed, under any of the
    names its street has in the PDF; reason is "ok", "street", "number" or "house"."""
    if not streets:
        return [], "street"
    if not keys:
        return [], "number"
    found = set()
    for key in keys:
        listed = [s.houses[key]["subqueues"] for s in streets if key in s.houses]
        if not listed:
            return [], "house"
        found.update(*listed)
    return sorted(found), "ok"
