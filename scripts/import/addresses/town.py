"""Tell Lviv buildings from those in the towns around it. Pure logic.

The OSM extract is a box around Lviv, so it also holds Sokilnyky, Bryukhovychi, Vynnyky and
others, which have their own "Шкільна" or "Січових Стрільців". The PDF lists those towns
separately, so their buildings must never take a Lviv subqueue.

Lviv proper has postcodes 79000 to 79079; the suburbs have 7949x or 81xxx. A building without
a postcode follows the postcoded buildings within RADIUS_M of it: it counts as Lviv only if
most of them are in Lviv. With none nearby it counts as outside: in this extract such
buildings are almost all in the suburbs. This only ever removes matches; it never adds one.
"""
import math
import re

LVIV_POSTCODE = re.compile(r"790[0-7]\d")
ANY_POSTCODE = re.compile(r"\d{5}")
RADIUS_M = 400
_CELL = 0.006  # degrees: over RADIUS_M both ways at Lviv's latitude


def postcode_side(postcode):
    """True for Lviv, False for elsewhere, None if missing or unreadable."""
    postcode = (postcode or "").strip()
    if not ANY_POSTCODE.fullmatch(postcode):
        return None
    return bool(LVIV_POSTCODE.fullmatch(postcode))


def centre(element):
    bounds = element.get("bounds")
    if bounds:
        return (bounds["minlat"] + bounds["maxlat"]) / 2, (bounds["minlon"] + bounds["maxlon"]) / 2
    points = [p for p in element.get("geometry") or [] if p]
    if not points:
        return None
    return sum(p["lat"] for p in points) / len(points), sum(p["lon"] for p in points) / len(points)


def _metres(a, b):
    dy = (a[0] - b[0]) * 111_320
    dx = (a[1] - b[1]) * 111_320 * math.cos(math.radians(a[0]))
    return math.hypot(dx, dy)


def _cell(point):
    return int(point[0] // _CELL), int(point[1] // _CELL)


def outside_lviv(elements):
    """Ids of buildings judged to be outside Lviv proper."""
    known, unknown = [], []
    for element in elements:
        point = centre(element)
        if point is None:
            continue
        side = postcode_side((element.get("tags") or {}).get("addr:postcode"))
        (unknown if side is None else known).append((element["id"], point, side))

    grid = {}
    for _, point, side in known:
        grid.setdefault(_cell(point), []).append((point, side))

    outside = {item_id for item_id, _, side in known if not side}
    for item_id, point, _ in unknown:
        row, col = _cell(point)
        votes = [
            side
            for dr in (-1, 0, 1) for dc in (-1, 0, 1)
            for other, side in grid.get((row + dr, col + dc), [])
            if _metres(point, other) <= RADIUS_M
        ]
        if votes.count(True) <= len(votes) / 2:
            outside.add(item_id)
    return outside
