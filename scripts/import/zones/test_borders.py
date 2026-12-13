import unittest

from shapely.geometry import Point, Polygon

from zones.borders import border_lines
from zones.network import city_blocks
from zones.output import area_features, border_features
from zones.projection import Projection

WEST = Polygon([(0, 0), (100, 0), (100, 100), (0, 100)])
EAST = Polygon([(100, 0), (200, 0), (200, 100), (100, 100)])


def side_label(line, labels_by_block, blocks, side):
    """Label of the block 1 m to the right (side=1) or left (side=-1) of the line's middle."""
    (x0, y0), (x1, y1) = line.coords[0], line.coords[1]
    length = ((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5
    # Right of travel direction (dx, dy) is (dy, -dx).
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    point = Point(mx + side * (y1 - y0) / length, my - side * (x1 - x0) / length)
    for block, label in zip(blocks, labels_by_block):
        if block.contains(point):
            return label
    return None


class BordersTest(unittest.TestCase):
    def test_single_block_outline_has_it_on_the_right(self):
        blocks = city_blocks([WEST.exterior])
        lines = border_lines(blocks, ["1.1"])
        self.assertEqual(len(lines), 1)
        line, a, b = lines[0]
        self.assertEqual((a, b), ("1.1", None))
        coords = list(line.coords)
        self.assertEqual(coords[0], coords[-1])
        self.assertFalse(Polygon(coords).exterior.is_ccw)  # clockwise: inside on the right

    def test_east_edge_runs_south_in_lonlat(self):
        projection = Projection(lon0=24.0, lat0=49.8)
        blocks = city_blocks([WEST.exterior])
        features = border_features(border_lines(blocks, ["1.1"]), projection)
        ring = features[0]["geometry"]["coordinates"]
        east = max(p[0] for p in ring)
        for p, q in zip(ring, ring[1:]):
            if p[0] == q[0] == east:
                self.assertGreater(p[1], q[1])  # north to south: block (west) on the right
                break
        else:
            self.fail("no east edge")

    def test_two_subqueues_share_one_line(self):
        blocks = city_blocks([WEST.exterior, EAST.exterior])
        labels = [("1.1" if b.centroid.x < 100 else "2.1") for b in blocks]
        lines = border_lines(blocks, labels)
        shared = [(l, a, b) for l, a, b in lines if b is not None]
        self.assertEqual(len(shared), 1)
        line, a, b = shared[0]
        self.assertEqual({a, b}, {"1.1", "2.1"})
        self.assertEqual(side_label(line, labels, blocks, 1), a)
        self.assertEqual(side_label(line, labels, blocks, -1), b)
        for line, a, b in lines:
            self.assertEqual(side_label(line, labels, blocks, 1), a)
        self.assertAlmostEqual(sum(l.length for l, _, _ in lines), 700)

    def test_same_subqueue_has_no_line_between(self):
        blocks = city_blocks([WEST.exterior, EAST.exterior])
        lines = border_lines(blocks, ["1.1", "1.1"])
        self.assertEqual([(a, b) for _, a, b in lines], [("1.1", None)])
        self.assertAlmostEqual(lines[0][0].length, 600)
        features = area_features(blocks, ["1.1", "1.1"], Projection())
        self.assertEqual(len(features), 1)
        self.assertEqual(features[0]["properties"], {"z": "1.1"})

    def test_uncoloured_neighbour(self):
        blocks = city_blocks([WEST.exterior, EAST.exterior])
        labels = [("1.1" if b.centroid.x < 100 else None) for b in blocks]
        lines = border_lines(blocks, labels)
        self.assertEqual({(a, b) for _, a, b in lines}, {("1.1", None)})
        self.assertAlmostEqual(sum(l.length for l, _, _ in lines), 400)
        for line, a, _ in lines:
            self.assertEqual(side_label(line, labels, blocks, 1), a)

    def test_hole_border_direction(self):
        outer = Polygon([(0, 0), (300, 0), (300, 300), (0, 300)]).exterior
        inner = Polygon([(100, 100), (200, 100), (200, 200), (100, 200)]).exterior
        blocks = city_blocks([outer, inner])
        labels = [("2.1" if b.area < 20_000 else "1.1") for b in blocks]
        for line, a, b in border_lines(blocks, labels):
            self.assertEqual(side_label(line, labels, blocks, 1), a)
            self.assertEqual(side_label(line, labels, blocks, -1), b)


if __name__ == "__main__":
    unittest.main()
