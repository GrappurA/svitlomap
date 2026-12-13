import unittest

from shapely.geometry import Point, box
from shapely.geometry.polygon import orient

from zones.borders import border_lines
from zones.split import split_large


def square(x0, y0, x1, y1):
    return orient(box(x0, y0, x1, y1), 1.0)


def label_at(blocks, labels, x, y):
    return next((l for b, l in zip(blocks, labels) if b.contains(Point(x, y))), None)


class SplitTest(unittest.TestCase):
    def test_large_mixed_block_gets_areas_around_houses_only(self):
        houses = [(square(100, 100, 110, 110), ["1.1"]), (square(140, 100, 150, 110), ["2.1"])]
        blocks, labels, count = split_large(
            [square(0, 0, 500, 500)], [{"1.1": 1.0, "2.1": 1.0}], [None], houses)
        self.assertEqual(count, 1)
        self.assertEqual(label_at(blocks, labels, 90, 105), "1.1")
        self.assertEqual(label_at(blocks, labels, 160, 105), "2.1")
        self.assertIsNone(label_at(blocks, labels, 400, 400))

    def test_small_or_coloured_blocks_are_kept(self):
        houses = [(square(10, 10, 20, 20), ["1.1"])]
        small, park = square(0, 0, 100, 100), square(100, 0, 600, 500)
        blocks, labels, count = split_large(
            [small, park], [{"1.1": 1.0}, {"1.1": 1.0}], [None, "1.1"], houses)
        self.assertEqual((blocks, labels, count), ([small, park], [None, "1.1"], 0))

    def test_same_subqueue_neighbour_has_no_border_between(self):
        park, street = square(0, 0, 500, 500), square(500, 0, 700, 500)
        houses = [(square(470, 100, 490, 110), ["1.1"])]
        blocks, labels, _ = split_large(
            [park, street], [{"1.1": 1.0, "2.1": 1.0}, {"1.1": 1.0}], [None, "1.1"], houses)
        shared = [line for line, _, _ in border_lines(blocks, labels)
                  if line.distance(Point(500, 105)) < 1]
        self.assertEqual(shared, [])


if __name__ == "__main__":
    unittest.main()
