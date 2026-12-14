import unittest

from addresses.register import RegisterError, check_columns, register_addresses
from addresses.register_match import place_points


def row(**fields):
    base = {"city_name": "Львів", "street_type": "вулиця", "street_s_name": "В. Янева",
            "housenumber": "23", "pavilion": "null", "x": "24.0117", "y": "49.8109"}
    return {**base, **fields}


def square(lon, lat, size=0.0002):
    return [[lon, lat], [lon + size, lat], [lon + size, lat + size], [lon, lat + size], [lon, lat]]


class RegisterTest(unittest.TestCase):
    def test_reads_street_as_osm_writes_it_and_ignores_pavilion(self):
        self.assertEqual(register_addresses([row(pavilion="2")]),
                         [("вулиця В. Янева", "23", 24.0117, 49.8109)])

    def test_skips_other_towns_bad_points_and_empty_numbers(self):
        rows = [row(city_name="Винники"), row(x="null"), row(x="30.5"), row(housenumber="null")]
        self.assertEqual(register_addresses(rows), [])

    def test_stops_when_columns_were_renamed(self):
        with self.assertRaises(RegisterError):
            check_columns(["city", "street", "x", "y"])


class PlacePointsTest(unittest.TestCase):
    outlines = [(1, square(24.0, 49.8)), (2, square(24.001, 49.8)), (3, square(24.002, 49.8))]

    def test_point_inside_belongs_to_its_outline_even_if_addressed(self):
        self.assertEqual(place_points([(24.0001, 49.8001)], self.outlines, {1}), {1: [0]})

    def test_loose_point_goes_to_nearest_unaddressed_outline_within_reach(self):
        # 5 m west of outline 2, about 57 m east of outline 1
        point = (24.001 - 5 / 71_770, 49.8001)
        self.assertEqual(place_points([point], self.outlines, set()), {2: [0]})
        self.assertEqual(place_points([point], self.outlines, {2}), {})

    def test_loose_point_skips_outlines_that_hold_a_point_and_far_ones(self):
        inside = (24.0011, 49.8001)
        loose = (24.001 - 5 / 71_770, 49.8001)
        far = (24.0005, 49.81)
        self.assertEqual(place_points([inside, loose, far], self.outlines, set()), {2: [0]})


if __name__ == "__main__":
    unittest.main()
