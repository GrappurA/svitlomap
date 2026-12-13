"""All OSM places, plus Overture places that duplicate neither source."""
from places.dedupe import same_place, simple_name


def _key(place):
    names = {simple_name(name) for name in place["names"]}
    return (place["lon"], place["lat"]), names


def merge(osm, overture):
    """(merged places, number of Overture duplicates dropped).

    `overture` must be ordered best first: the first of two duplicates wins.
    Closed OSM places are left out but still hide their Overture twins.
    """
    merged = [place for place in osm if not place["closed"]]
    seen = [_key(place) for place in osm]
    duplicates = 0
    for place in overture:
        key = _key(place)
        if any(same_place(key, other) for other in seen):
            duplicates += 1
            continue
        seen.append(key)
        merged.append(place)
    return merged, duplicates
