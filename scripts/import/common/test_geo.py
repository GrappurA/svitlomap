import unittest

from common.geo import centroid, contains, distance_to_outline

SQUARE = [[24.0, 49.8], [24.002, 49.8], [24.002, 49.802], [24.0, 49.802], [24.0, 49.8]]


class GeoTest(unittest.TestCase):
    def test_centroid(self):
        lon, lat = centroid(SQUARE)
        self.assertAlmostEqual(lon, 24.001)
        self.assertAlmostEqual(lat, 49.801)

    def test_centroid_ignores_extra_points_on_an_edge(self):
        ring = SQUARE[:1] + [[24.0005, 49.8], [24.001, 49.8]] + SQUARE[1:]
        self.assertAlmostEqual(centroid(ring)[0], 24.001)

    def test_flat_ring(self):
        lon, lat = centroid([[24.0, 49.8], [24.002, 49.8], [24.004, 49.8], [24.0, 49.8]])
        self.assertAlmostEqual(lon, 24.002)
        self.assertAlmostEqual(lat, 49.8)

    def test_contains_and_distance(self):
        self.assertTrue(contains(SQUARE, 24.001, 49.801))
        self.assertFalse(contains(SQUARE, 24.003, 49.801))
        self.assertAlmostEqual(distance_to_outline(SQUARE, 24.001, 49.8021), 11.13, 1)


if __name__ == "__main__":
    unittest.main()
