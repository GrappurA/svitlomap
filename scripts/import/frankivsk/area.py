"""The boundary of Івано-Франківськ: outer rings, minus the enclaves inside them. Pure logic.

Read from the OpenStreetMap API's relation/<id>/full.json. The relation has `inner` ways, which
villages/osm_map.boundary_rings does not accept.
"""
from common.geo import contains
from villages.osm_map import join_ways

RELATION = 2362670


def rings_by_role(elements, relation_id=RELATION):
    """{"outer": rings, "inner": rings}, each ring a closed [[lon, lat], ...]."""
    nodes = {e["id"]: [e["lon"], e["lat"]] for e in elements if e["type"] == "node"}
    ways = {e["id"]: e["nodes"] for e in elements if e["type"] == "way"}
    relation = next(e for e in elements if e["type"] == "relation" and e["id"] == relation_id)
    members = [m for m in relation["members"] if m["type"] == "way"]
    unknown = {m["role"] for m in members} - {"outer", "inner"}
    if unknown:
        raise ValueError(f"unknown way roles in the boundary: {unknown}")
    result = {}
    for role in ("outer", "inner"):
        refs = [ways[m["ref"]] for m in members if m["role"] == role]
        result[role] = [[nodes[n] for n in ring] for ring in join_ways(refs)] if refs else []
    return result


def inside(rings, lon, lat):
    return (any(contains(r, lon, lat) for r in rings["outer"])
            and not any(contains(r, lon, lat) for r in rings["inner"]))
