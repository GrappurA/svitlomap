import unittest

from shapely.geometry import box
from shapely.geometry.polygon import orient

from zones.absorb import absorb, drop_far


def square(x0, y0, x1, y1):
    return orient(box(x0, y0, x1, y1), 1.0)


class AbsorbTest(unittest.TestCase):
    def test_small_empty_block_takes_its_neighbour(self):
        blocks = [square(0, 0, 200, 50), square(200, 0, 250, 50)]
        self.assertEqual(absorb(blocks, [{"1.1": 1.0}, {}], ["1.1", None]), ["1.1", "1.1"])

    def test_chain_of_fillers_is_filled(self):
        blocks = [square(0, 0, 200, 50), square(200, 0, 250, 50), square(250, 0, 300, 50)]
        self.assertEqual(absorb(blocks, [{"1.1": 1.0}, {}, {}], ["1.1", None, None]),
                         ["1.1", "1.1", "1.1"])

    def test_mixed_block_and_large_park_stay_uncoloured(self):
        blocks = [square(0, 0, 200, 200), square(200, 0, 250, 50), square(0, 200, 200, 400)]
        totals = [{"1.1": 1.0}, {"1.1": 1.0, "2.1": 1.0}, {}]
        self.assertEqual(absorb(blocks, totals, ["1.1", None, None]), ["1.1", None, None])

    def test_long_sliver_stays_blank(self):
        blocks = [square(0, 0, 1000, 50), square(0, 50, 1000, 54)]
        self.assertEqual(absorb(blocks, [{"1.1": 1.0}, {}], ["1.1", None]), ["1.1", None])

    def test_short_median_fills(self):
        blocks = [square(0, 0, 240, 50), square(0, 50, 240, 54)]
        self.assertEqual(absorb(blocks, [{"1.1": 1.0}, {}], ["1.1", None]), ["1.1", "1.1"])

    def test_fills_far_from_every_house_are_dropped(self):
        blocks = [box(x, 0, x + 10, 10) for x in (0, 10, 200)]
        won, filled = ["1.1", None, None], ["1.1", "1.1", "1.1"]
        houses = [box(1, 1, 2, 2)]
        self.assertEqual(drop_far(blocks, won, filled, houses, 100), ["1.1", "1.1", None])
        self.assertEqual(drop_far(blocks, won, filled, houses, None), filled)


if __name__ == "__main__":
    unittest.main()
