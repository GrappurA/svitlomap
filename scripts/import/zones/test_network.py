import unittest

from shapely.geometry import LineString, Point, Polygon

from zones.assign import block_totals
from zones.network import zone_roads, city_blocks


def grid():
    """Three streets each way, 100 m apart: four 100 m blocks."""
    lines = [LineString([(0, y), (200, y)]) for y in (0, 100, 200)]
    lines += [LineString([(x, 0), (x, 200)]) for x in (0, 100, 200)]
    return lines


class NetworkTest(unittest.TestCase):
    def test_grid_gives_four_ccw_blocks(self):
        blocks = city_blocks(grid())
        self.assertEqual(len(blocks), 4)
        for block in blocks:
            self.assertAlmostEqual(block.area, 10_000)
            self.assertTrue(block.exterior.is_ccw)

    def test_simplifying_wiggles_leaves_no_gaps(self):
        wiggly = LineString([(100, 0), (100.5, 50), (99.6, 120), (100, 200)])
        lines = [line for line in grid() if line.coords[0] != (100, 0)] + [wiggly]
        blocks = city_blocks(lines)
        self.assertEqual(len(blocks), 4)
        self.assertAlmostEqual(sum(b.area for b in blocks), 40_000, places=3)
        for block in blocks:
            self.assertNotIn((100.5, 50), list(block.exterior.coords))

    def test_buildings_land_in_blocks(self):
        blocks = city_blocks(grid())
        house = Point(50, 50).buffer(5)
        far = Polygon([(500, 500), (510, 500), (510, 510)])
        totals, outside = block_totals(blocks, [(house, ["1.1", "2.1"]), (far, ["3.1"])])
        self.assertEqual(outside, 1)
        filled = [t for t in totals if t]
        self.assertEqual(len(filled), 1)
        self.assertAlmostEqual(filled[0]["1.1"], house.area / 2)

    def test_driveways_bound_no_block(self):
        ways = [{"tags": {"highway": "residential"}}, {"tags": {"highway": "service"}},
                {"tags": {"railway": "rail"}}, {"tags": {}}]
        self.assertEqual(zone_roads(ways), [ways[0], ways[2]])


if __name__ == "__main__":
    unittest.main()
