import unittest

from shapely.geometry import Point, Polygon, box
from shapely.geometry.polygon import orient

from zones.borders import border_lines
from zones.split import MIXED, split_blocks


def square(x0, y0, x1, y1):
    return orient(box(x0, y0, x1, y1), 1.0)


def label_at(blocks, labels, x, y):
    return next((l for b, l in zip(blocks, labels) if b.contains(Point(x, y))), None)


class SplitTest(unittest.TestCase):
    def test_large_mixed_block_gets_areas_around_houses_only(self):
        houses = [(square(100, 100, 110, 110), ["1.1"]), (square(140, 100, 150, 110), ["2.1"])]
        blocks, labels, count = split_blocks(
            [square(0, 0, 500, 500)], [{"1.1": 1.0, "2.1": 1.0}], [None], houses)
        self.assertEqual(count, 1)
        self.assertEqual(label_at(blocks, labels, 90, 105), "1.1")
        self.assertEqual(label_at(blocks, labels, 160, 105), "2.1")
        self.assertIsNone(label_at(blocks, labels, 400, 400))

    def test_blocks_without_houses_are_kept(self):
        houses = [(square(10, 10, 20, 20), ["1.1"])]
        island, park = square(200, 0, 210, 10), square(300, 0, 800, 500)
        blocks, labels, count = split_blocks(
            [square(0, 0, 100, 100), island, park], [{"1.1": 1.0}, {}, {}],
            ["1.1", "1.1", None], houses)
        self.assertEqual(count, 1)
        self.assertEqual(label_at(blocks, labels, 205, 5), "1.1")
        self.assertIsNone(label_at(blocks, labels, 500, 200))

    def test_other_subqueue_house_at_edge_gets_own_colour(self):
        houses = [(square(10, 10, 30, 30), ["1.1"]), (square(40, 10, 60, 30), ["1.1"]),
                  (square(70, 10, 90, 30), ["1.1"]), (square(80, 80, 95, 95), ["2.1"])]
        blocks, labels, _ = split_blocks(
            [square(0, 0, 100, 100)], [{"1.1": 3.0, "2.1": 1.0}], ["1.1"], houses)
        self.assertEqual(label_at(blocks, labels, 97, 97), "2.1")
        self.assertEqual(label_at(blocks, labels, 5, 5), "1.1")

    def test_ground_far_from_houses_is_blank_but_small_courtyards_fill(self):
        ring = [(square(0, 0, 200, 10), ["1.1"]), (square(0, 190, 200, 200), ["1.1"]),
                (square(0, 0, 10, 200), ["1.1"]), (square(190, 0, 200, 200), ["1.1"])]
        blocks, labels, _ = split_blocks(
            [square(-50, -50, 250, 250)], [{"1.1": 1.0}], ["1.1"], ring)
        self.assertEqual(label_at(blocks, labels, 100, 100), None)  # 120 m yard, 60 m from houses
        small = [(square(0, 0, 90, 5), ["1.1"]), (square(0, 85, 90, 90), ["1.1"]),
                 (square(0, 0, 5, 90), ["1.1"]), (square(85, 0, 90, 90), ["1.1"])]
        blocks, labels, _ = split_blocks(
            [square(-50, -50, 140, 140)], [{"1.1": 1.0}], ["1.1"], small)
        self.assertEqual(label_at(blocks, labels, 45, 45), "1.1")  # 40 m from houses, small hole
        self.assertIsNone(label_at(blocks, labels, -45, -45))  # corner beyond reach

    def test_same_subqueue_neighbour_has_no_border_between(self):
        park, street = square(0, 0, 500, 500), square(500, 0, 700, 500)
        houses = [(square(470, 100, 490, 110), ["1.1"])]
        blocks, labels, _ = split_blocks(
            [park, street], [{"1.1": 1.0, "2.1": 1.0}, {"1.1": 1.0}], [None, "1.1"], houses)
        shared = [line for line, _, _ in border_lines(blocks, labels)
                  if line.distance(Point(500, 105)) < 1]
        self.assertEqual(shared, [])

    def test_every_house_outline_is_wholly_its_own_colour(self):
        # Close neighbours of other subqueues, one rotated so outline samples miss its corners.
        hall = (square(0, 0, 80, 80), ["1.1"])
        near = (orient(Polygon([(84, 40), (100, 30), (110, 46), (94, 56)]), 1.0), ["2.1"])
        top = (square(30, 83, 50, 100), ["3.1"])
        houses = [hall, near, top]
        blocks, labels, _ = split_blocks(
            [square(-50, -50, 160, 150)], [{"1.1": 1.0}], [None], houses)
        for polygon, (label,) in houses:
            own = sum(b.intersection(polygon).area for b, l in zip(blocks, labels) if l == label)
            self.assertAlmostEqual(own, polygon.area, delta=0.5)

    def test_house_on_two_subqueues_gets_mixed_ground(self):
        houses = [(square(0, 0, 20, 20), ["1.1"]), (square(60, 0, 80, 20), ["1.1", "2.1"])]
        blocks, labels, _ = split_blocks(
            [square(-40, -40, 120, 60)], [{"1.1": 1.0}], ["1.1"], houses)
        self.assertEqual(label_at(blocks, labels, 70, 10), MIXED)
        self.assertEqual(label_at(blocks, labels, 10, 10), "1.1")


if __name__ == "__main__":
    unittest.main()
