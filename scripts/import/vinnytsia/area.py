"""Вінниця and Стрижавка: the import box and the two OSM boundaries. Pure logic.

data/vinnytsia/osm-boundaries.json is an Overpass `out geom` answer for the relations
361818 (Вінниця, admin_level 9) and 5257894 (Стрижавка).
"""
from common.cities import CITIES
from common.geo import centroid, contains
from villages.osm_map import boundary_rings

BOX = CITIES["vinnytsia"].box  # west, south, east, north
VINNYTSIA = 361818
STRYZHAVKA = 5257894


def _overpass_to_osm_api(elements, relation):
    """Overpass `out geom` relation -> the node/way/relation list boundary_rings reads."""
    out, node_ids = [], {}
    for element in elements:
        if element["type"] != "relation" or element["id"] != relation:
            continue
        members = []
        for index, member in enumerate(element["members"]):
            if member["type"] != "way" or member.get("role") not in ("outer", ""):
                continue
            way_nodes = []
            for point in member.get("geometry") or []:
                key = (point["lon"], point["lat"])
                if key not in node_ids:
                    node_ids[key] = len(node_ids) + 1
                    out.append({"type": "node", "id": node_ids[key],
                                "lon": point["lon"], "lat": point["lat"]})
                way_nodes.append(node_ids[key])
            out.append({"type": "way", "id": index + 1, "nodes": way_nodes})
            members.append({"type": "way", "ref": index + 1, "role": "outer"})
        out.append({"type": "relation", "id": relation, "members": members})
    return out


def boundary(elements, relation):
    """Outer rings [[lon, lat], ...] of one relation in an Overpass answer."""
    return boundary_rings(_overpass_to_osm_api(elements, relation), relation)


def inside(rings, ring):
    """Whether the centre of a building outline is in any of the rings."""
    lon, lat = centroid(ring)
    return any(contains(r, lon, lat) for r in rings)
