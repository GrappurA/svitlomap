"""Turn answers of the OpenStreetMap API into the shapes the imports read. Pure logic.

The API gives nodes, ways and relations apart; the imports expect Overpass `out geom`, where a
way carries its points.
"""

AMENITIES = {"cafe", "restaurant", "fast_food", "bar", "library"}
ROADS = {
    "motorway", "trunk", "primary", "secondary", "tertiary", "unclassified", "residential",
    "living_street", "pedestrian", "motorway_link", "trunk_link", "primary_link",
    "secondary_link", "tertiary_link",
}


def tiles(box, step):
    """Boxes of at most `step` degrees a side covering the box."""
    west, south, east, north = box
    out, y = [], south
    while y < north:
        x = west
        while x < east:
            out.append((x, y, min(x + step, east), min(y + step, north)))
            x += step
        y += step
    return out


def join_ways(ways):
    """Closed rings from the boundary's member ways, whatever their order and direction.

    A village can have several parts, so there can be several rings.
    """
    rest = [list(way) for way in ways if len(way) > 1]
    rings = []
    while rest:
        ring = rest.pop(0)
        while ring[0] != ring[-1]:
            index = next((i for i, way in enumerate(rest) if ring[-1] in (way[0], way[-1])), None)
            if index is None:
                raise ValueError("the boundary is not closed")
            way = rest.pop(index)
            ring.extend(way[1:] if way[0] == ring[-1] else way[-2::-1])
        rings.append(ring)
    if not rings:
        raise ValueError("the boundary has no ways")
    return rings


def boundary_rings(elements, relation_id):
    """Closed [lon, lat] rings of a boundary relation's outer ways."""
    nodes = {e["id"]: [e["lon"], e["lat"]] for e in elements if e["type"] == "node"}
    ways = {e["id"]: e for e in elements if e["type"] == "way"}
    relation = next(e for e in elements if e["type"] == "relation" and e["id"] == relation_id)
    roles = {m["role"] for m in relation["members"] if m["type"] == "way"}
    if roles != {"outer"}:
        raise ValueError(f"the boundary has way roles this import does not know: {roles}")
    outer = [ways[m["ref"]]["nodes"] for m in relation["members"] if m["type"] == "way"]
    return [[nodes[node] for node in ring] for ring in join_ways(outer)]


def merge_answers(answers):
    """All elements of several map answers, each once."""
    found = {}
    for elements in answers:
        for element in elements:
            found[(element["type"], element["id"])] = element
    return list(found.values())


def with_geometry(way, nodes):
    points = [nodes[n] for n in way["nodes"] if n in nodes]
    return {
        "type": "way", "id": way["id"], "tags": way.get("tags") or {},
        "geometry": [{"lat": p["lat"], "lon": p["lon"]} for p in points],
    }


def _centre(points):
    lats, lons = [p["lat"] for p in points], [p["lon"] for p in points]
    return {"lat": (min(lats) + max(lats)) / 2, "lon": (min(lons) + max(lons)) / 2}


def split_layers(elements):
    """{"buildings", "roads", "places"} as Overpass would give them, each by id."""
    nodes = {e["id"]: e for e in elements if e["type"] == "node"}
    layers = {"buildings": [], "roads": [], "places": []}
    for element in sorted(elements, key=lambda e: (e["type"], e["id"])):
        tags = element.get("tags") or {}
        if element["type"] == "node" and tags.get("amenity") in AMENITIES:
            layers["places"].append({"type": "node", "id": element["id"], "tags": tags,
                                     "lat": element["lat"], "lon": element["lon"]})
        if element["type"] != "way":
            continue
        way = with_geometry(element, nodes)
        if not way["geometry"]:
            continue
        if "building" in tags:
            layers["buildings"].append(way)
        if tags.get("highway") in ROADS or tags.get("railway") == "rail":
            layers["roads"].append(way)
        if tags.get("amenity") in AMENITIES:
            layers["places"].append({"type": "way", "id": way["id"], "tags": tags,
                                     "center": _centre(way["geometry"])})
    return layers
