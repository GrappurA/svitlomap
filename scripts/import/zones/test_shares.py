import unittest

from zones.projection import Projection
from zones.shares import add_building, winner


class SharesTest(unittest.TestCase):
    def test_split_between_subqueues(self):
        totals = {}
        add_building(totals, ["1.1", "2.1"], 100)
        add_building(totals, ["1.1"], 50)
        add_building(totals, [], 999)
        self.assertEqual(totals, {"1.1": 100, "2.1": 50})

    def test_threshold(self):
        self.assertEqual(winner({"1.1": 60, "2.1": 40}), "1.1")
        self.assertIsNone(winner({"1.1": 59, "2.1": 41}))
        self.assertIsNone(winner({}))

    def test_projection_round_trip(self):
        projection = Projection()
        x, y = projection.forward(24.05, 49.83)
        self.assertGreater(x, 0)
        self.assertLess(y, 0)
        lon, lat = projection.inverse(x, y)
        self.assertAlmostEqual(lon, 24.05)
        self.assertAlmostEqual(lat, 49.83)


if __name__ == "__main__":
    unittest.main()
