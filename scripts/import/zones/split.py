"""Split blocks into the ground around their houses. Pure geometry, in metres.

Each house gets the ground within REACH_M of it, the nearer house winning where two meet, so a
house on another subqueue at a block's edge shows its own colour. Ground farther from every house
(parks, lakes, yards) stays blank; enclosed blank holes under HOLE_M2 are filled.
Every point of a house is nearer its own wall than any other house, so no house ever sits
inside another colour. Houses fed by several subqueues get the label MIXED, which the map leaves
uncoloured.
"""
import shapely
from shapely.geometry import MultiPoint, Polygon
from shapely.geometry.polygon import orient

REACH_M = 30
HOLE_M2 = 3_000  # enclosed courtyards smaller than this are filled
MIXED = "mixed"
SPACING_M = 5  # distance between sample points on a house outline
MIN_PIECE_M2 = 1
GRID_M = 0.01


def _seeds(houses):
    """{(x, y): subqueue} along every house outline."""
    seeds = {}
    for polygon, subqueue in houses:
        ring = shapely.segmentize(polygon.exterior, SPACING_M)
        for point in ring.coords:
            seeds.setdefault((round(point[0], 1), round(point[1], 1)), subqueue)
    return seeds


def _faces(lines):
    noded = shapely.get_parts(shapely.unary_union(lines, grid_size=GRID_M))
    return shapely.get_parts(shapely.polygonize(noded))


def _fill_holes(area, hole=HOLE_M2):
    """The area with its enclosed holes under `hole` m2 filled."""
    parts = []
    for part in shapely.get_parts(area):
        if part.geom_type != "Polygon":
            continue
        kept = [ring for ring in part.interiors if Polygon(ring).area >= hole]
        parts.append(Polygon(part.exterior, kept))
    return shapely.unary_union(parts, grid_size=GRID_M) if parts else Polygon()


def house_areas(block, houses, reach=REACH_M):
    """[(polygon, subqueue)] covering the block's ground within `reach` of its houses.

    `houses` is a list of (projected polygon, subqueue).
    """
    seeds = _seeds(houses)
    if not seeds:
        return []
    points = [shapely.Point(xy) for xy in seeds]
    labels = list(seeds.values())
    cells = shapely.get_parts(shapely.voronoi_polygons(MultiPoint(points), extend_to=block))
    # Cells are convex: round their points, then repair. GEOS's default snapping can fail here.
    cells = shapely.make_valid(shapely.set_precision(cells, GRID_M, mode="pointwise"))
    found_points, found_cells = shapely.STRtree(cells).query(points, predicate="intersects")
    by_label = {}
    for point, cell in zip(found_points.tolist(), found_cells.tolist()):
        by_label.setdefault(labels[point], []).append(cells[cell])
    regions = {label: shapely.unary_union(group, grid_size=GRID_M) for label, group in sorted(by_label.items())}

    near = shapely.unary_union([polygon for polygon, _ in houses]).buffer(reach, quad_segs=4)
    near = _fill_holes(near.intersection(block))
    out = []
    for face in _faces([near.boundary] + [region.boundary for region in regions.values()]):
        inside = face.point_on_surface()
        if face.area < MIN_PIECE_M2 or not near.contains(inside):
            continue
        label = next((l for l, region in regions.items() if region.contains(inside)), None)
        if label is not None:
            out.append((orient(face, 1.0), label))
    return out


def split_blocks(blocks, totals, labels, buildings):
    """(blocks, labels, split count) with every block holding houses replaced by their areas.

    `buildings` is a list of (projected polygon, subqueues). Houses fed by several subqueues
    get MIXED ground. Blocks without houses (fillers, parks) are kept as they are.
    """
    single = [(polygon, q[0] if len(set(q)) == 1 else MIXED) for polygon, q in buildings if q]
    if not single:
        return list(blocks), list(labels), 0
    tree = shapely.STRtree(shapely.point_on_surface([polygon for polygon, _ in single]))

    replaced = {}
    for index, block in enumerate(blocks):
        if not totals[index]:
            continue
        inside = tree.query(block, predicate="intersects")
        if len(inside):
            replaced[index] = house_areas(block, [single[i] for i in sorted(inside.tolist())])
    if not replaced:
        return list(blocks), list(labels), 0

    pieces = []
    for index, (block, label) in enumerate(zip(blocks, labels)):
        pieces.extend(replaced[index] if index in replaced else [(block, label)])
    out_blocks, out_labels = _renode(pieces)
    return out_blocks, out_labels, len(replaced)


def _renode(pieces):
    """Give touching pieces identical edge vertices, which the border lines rely on."""
    polygons = [polygon for polygon, _ in pieces]
    faces = _faces([polygon.boundary for polygon in polygons])
    points = shapely.point_on_surface(faces)
    face_ids, piece_ids = shapely.STRtree(polygons).query(points, predicate="intersects")
    piece_of = {}
    for face, piece in zip(face_ids.tolist(), piece_ids.tolist()):
        piece_of.setdefault(face, piece)
    blocks, labels = [], []
    for index, face in enumerate(faces):
        if index in piece_of:
            blocks.append(orient(face, 1.0))
            labels.append(pieces[piece_of[index]][1])
    return blocks, labels
