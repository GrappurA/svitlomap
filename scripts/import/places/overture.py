"""Turn Overture rows into candidate places."""
from places.categories import from_overture
from places.junk import junk_reason

MIN_CONFIDENCE = 0.5


def parse(rows):
    """rows: dicts with id, name, category, leaf, confidence, operating_status, lon, lat.

    Returns (places sorted best first, junk as (reason, name, id)).
    """
    places, junk = [], []
    for row in sorted(rows, key=lambda r: (-(r["confidence"] or 0), r["id"])):
        category = from_overture(row["category"], row.get("leaf"), row["name"])
        if (category is None or (row["confidence"] or 0) < MIN_CONFIDENCE
                or (row["operating_status"] or "open") != "open"):
            continue
        name = " ".join((row["name"] or "").split())
        reason = junk_reason(name, category)
        if reason:
            junk.append((reason, name, row["id"]))
            continue
        places.append({
            "id": f"overture:{row['id']}",
            "name": name,
            "names": [name],
            "category": category,
            "lat": row["lat"],
            "lon": row["lon"],
            "opening_hours": None,
            "source": "overture",
        })
    return places, junk
