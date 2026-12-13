"""Turn Overpass elements into candidate places."""
from places.categories import from_osm


def clean(text):
    return " ".join((text or "").split())


def is_closed(tags):
    return (tags.get("closed") == "yes" or tags.get("disused") == "yes"
            or tags.get("opening_hours") == "closed")


def parse(elements):
    """(places, skipped counts by reason). Closed places are kept, flagged, for dedupe."""
    places, skipped = [], {}
    for element in elements:
        tags = element.get("tags", {})
        point = element.get("center", element)
        names = [clean(tags.get(key)) for key in ("name", "name:uk", "name:en")]
        names = [name for name in names if name]
        category = from_osm(tags.get("amenity"))
        reason = None
        if not names:
            reason = "unnamed"
        elif category is None:
            reason = "unknown amenity"
        elif "lat" not in point or "lon" not in point:
            reason = "no position"
        if reason:
            skipped[reason] = skipped.get(reason, 0) + 1
            continue
        places.append({
            "id": f"osm:{element['type']}/{element['id']}",
            "name": names[0],
            "names": names,
            "category": category,
            "lat": point["lat"],
            "lon": point["lon"],
            "opening_hours": clean(tags.get("opening_hours")) or None,
            "source": "osm",
            "closed": is_closed(tags),
        })
    return places, skipped
