"""Split large mixed blocks into the ground around their houses. Pure geometry, in metres.

A large block (a park with houses along its streets) rarely has one subqueue with 60% of the
area, and would stay blank. Instead each house gets the ground within REACH_M of it, the nearer
house winning where two meet. The rest of the block stays blank.
"""
import shapely
from shapely.geometry import MultiPoint
from shapely.geometry.polygon import orient

LARGE_M2 = 50_000
REACH_M = 40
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
    cells = shapely.make_valid(shapely.set_precision(cells, GRID_M))
    found_points, found_cells = shapely.STRtree(cells).query(points, predicate="intersects")
    by_label = {}
    for point, cell in zip(found_points.tolist(), found_cells.tolist()):
        by_label.setdefault(labels[point], []).append(cells[cell])
    regions = {label: shapely.unary_union(group, grid_size=GRID_M) for label, group in sorted(by_label.items())}

    near = shapely.unary_union([polygon for polygon, _ in houses]).buffer(reach, quad_segs=4)
    near = near.intersection(block)
    out = []
    for face in _faces([near.boundary] + [region.boundary for region in regions.values()]):
        inside = face.point_on_surface()
        if face.area < MIN_PIECE_M2 or not near.contains(inside):
            continue
        label = next((l for l, region in regions.items() if region.contains(inside)), None)
        if label is not None:
            out.append((orient(face, 1.0), label))
    return out


def split_large(blocks, totals, labels, buildings):
    """(blocks, labels, split count) with large mixed blocks replaced by their house areas.

    `buildings` is a list of (projected polygon, subqueues). Houses fed by several subqueues
    are striped on the map and take no ground of their own.
    """
    targets = [i for i, block in enumerate(blocks)
               if labels[i] is None and totals[i] and block.area >= LARGE_M2]
    if not targets:
        return list(blocks), list(labels), 0
    single = [(polygon, q[0]) for polygon, q in buildings if len(set(q)) == 1]
    if not single:
        return list(blocks), list(labels), 0
    tree = shapely.STRtree(shapely.point_on_surface([polygon for polygon, _ in single]))

    replaced = {}
    for index in targets:
        inside = tree.query(blocks[index], predicate="intersects")
        replaced[index] = house_areas(blocks[index], [single[i] for i in sorted(inside.tolist())])

    pieces = []
    for index, (block, label) in enumerate(zip(blocks, labels)):
        pieces.extend(replaced[index] if index in replaced else [(block, label)])
    out_blocks, out_labels = _renode(pieces)
    return out_blocks, out_labels, len(targets)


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
