"""Give each LOE house the centroid of an OSM building matched to it. Pure logic."""
from common.geo import area, centroid

DIGITS = 5  # about 1 m


def house_points(matched):
    """matched: (BuildingMatch, building id, ring) triples.

    Returns {(LOE street key, house key): (lat, lon)}. When several buildings carry an address,
    one tagged with fewer houses wins, then the larger one, then the lower id.
    """
    best = {}
    for match, building_id, ring in matched:
        if match.reason != "ok" or ring is None:
            continue
        rank = (len(match.keys), -area(ring), building_id)
        for house in match.keys:
            key = (match.street.key, house)
            if key not in best or rank < best[key][0]:
                best[key] = (rank, ring)
    points = {}
    for key, (_, ring) in best.items():
        lon, lat = centroid(ring)
        points[key] = (round(lat, DIGITS), round(lon, DIGITS))
    return points
