"""Give OSM buildings their LOE subqueues and turn them into compact GeoJSON. Pure logic."""
from addresses.houses import osm_house_keys

LVIV_NAMES = {"львів", "lviv", "львов"}
DIGITS = 5  # about 1 m


def address_of(element):
    """(street, housenumber) of an OSM building, or None. Other towns' addresses are left out."""
    tags = element.get("tags") or {}
    street, number = tags.get("addr:street"), tags.get("addr:housenumber")
    if not street or not number:
        return None
    city = tags.get("addr:city")
    if city and city.strip().lower() not in LVIV_NAMES:
        return None
    return street.strip(), number.strip()


class BuildingMatch:
    """Outcome for one addressed building."""

    def __init__(self, street=None, keys=(), subqueues=(), reason="none"):
        self.street = street  # LOE Street or None
        self.keys = list(keys)
        self.subqueues = sorted(subqueues)
        self.reason = reason  # "ok", "street", "house", "number"


def match_building(address, street_of, catalog):
    """address: (OSM street, number); street_of: {OSM street name: LOE key or None}."""
    osm_street, number = address
    key = street_of.get(osm_street)
    if key is None:
        return BuildingMatch(reason="street")
    street = catalog.streets[key]
    keys = osm_house_keys(number)
    if not keys:
        return BuildingMatch(street, reason="number")
    found = set()
    for house in keys:
        entry = street.houses.get(house)
        if entry is None:
            return BuildingMatch(street, keys, reason="house")
        found |= entry["subqueues"]
    return BuildingMatch(street, keys, found, reason="ok")


def ring_of(element):
    ring = []
    for point in element.get("geometry") or []:
        if not point:
            continue
        xy = [round(point["lon"], DIGITS), round(point["lat"], DIGITS)]
        if not ring or ring[-1] != xy:
            ring.append(xy)
    if ring and ring[0] != ring[-1]:
        ring.append(ring[0])
    return ring if len(ring) >= 4 else None


def feature(element, subqueues):
    ring = ring_of(element)
    if ring is None:
        return None
    properties = {"q": subqueues} if subqueues else {}
    return {
        "type": "Feature",
        "id": element["id"],
        "properties": properties,
        "geometry": {"type": "Polygon", "coordinates": [ring]},
    }
