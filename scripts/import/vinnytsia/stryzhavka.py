"""Стрижавка: VOE's street names -> OSM roads with their subqueues. Pure logic."""
from addresses.streets import key_of
from vinnytsia.aliases import town_name_for
from vinnytsia.street_match import OsmStreets


def road_names(roads, inside):
    """Names of named OSM roads with a point inside the town. inside(lon, lat) -> bool."""
    return sorted({(r.get("tags") or {})["name"] for r in roads
                   if (r.get("tags") or {}).get("name")
                   and any(inside(p["lon"], p["lat"]) for p in r.get("geometry") or [] if p)})


def street_subqueues(rows, names):
    """({OSM road key: subqueues}, [VOE (name, type) not found]) for Стрижавка's rows.

    names: OSM road names of the town."""
    osm = OsmStreets(names)
    plan, missing = {}, []
    for row in rows:
        if row.area != "stryzhavka":
            continue
        key = osm.find(row.street, row.kind, town_name_for(row.street, row.kind))
        if key is None:
            if (row.street, row.kind) not in missing:
                missing.append((row.street, row.kind))
            continue
        plan.setdefault(key, set()).add(row.subqueue)
    return plan, missing


def listed_roads(roads, plan):
    """[(road key, [(lon, lat)])] of the OSM roads whose name is a listed street."""
    out = []
    for road in roads:
        name = (road.get("tags") or {}).get("name")
        if name and key_of(name) in plan:
            out.append((key_of(name), [(p["lon"], p["lat"]) for p in road.get("geometry") or [] if p]))
    return out
