"""Places of the villages (common/villages.py), by the same rules as Lviv's. Pure logic."""
from common.villages import box_of, is_inside
from places.merge import merge
from places.osm import parse as parse_osm
from places.overture import parse as parse_overture


def village_places(data):
    """(places inside the village, junk as (reason, name, id))."""
    osm, _ = parse_osm(data["places"])
    overture, junk = parse_overture(data["overture"])
    # Merged before cutting at the boundary, so a twin just outside still hides its double.
    merged, _ = merge(osm, overture)
    return [p for p in merged if is_inside(data["boundary"], p["lon"], p["lat"])], junk


def clear_sql(boundaries):
    """DELETE of the villages' old rows. Their boxes hold no Lviv places."""
    parts = []
    for west, south, east, north in map(box_of, boundaries):
        parts.append(f"DELETE FROM places WHERE lat BETWEEN {south} AND {north} "
                     f"AND lon BETWEEN {west} AND {east};\n")
    return "".join(parts)
