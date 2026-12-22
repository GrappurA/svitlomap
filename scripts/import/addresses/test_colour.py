import unittest

from addresses.catalog import build_catalog
from addresses.colour import add_only, colour
from addresses.streets import StreetMatcher

ROWS = [["3.1", "Львів", "Кордуби", "2-А"], ["4.1", "Львів", "Кордуби", "2, 6"]]
OSM, REGISTER = "вулиця Мирона Кордуби", "вулиця М. Кордуби"


def square(building_id, lon):
    corners = [(lon, 49.0), (lon + 0.001, 49.0), (lon + 0.001, 49.001), (lon, 49.001)]
    return {"id": building_id, "geometry": [{"lon": x, "lat": y} for x, y in corners]}


class ColourTest(unittest.TestCase):
    def setUp(self):
        self.catalog = build_catalog(ROWS)
        elements = [square(1, 24.0), square(2, 24.01)]
        addresses = {1: (OSM, "2"), 2: (OSM, "6")}
        register, placed = [(REGISTER, "2а", 24.0, 49.0)], {1: [0]}
        matcher = StreetMatcher(["Кордуби"])
        names = [OSM, REGISTER]
        plain = matcher.match_all(names, {})
        plain[OSM] = None  # as before the pair: only the register name is known
        self.base = colour(elements, addresses, placed, register, plain, self.catalog)
        self.both = add_only(self.base, colour(elements, addresses, placed, register,
                                               matcher.match_all(names, {OSM: "Кордуби"}),
                                               self.catalog))

    def test_grey_building_is_coloured(self):
        self.assertNotIn(2, self.base.subqueues)
        self.assertEqual(self.both.subqueues[2], ["4.1"])

    def test_colour_already_there_is_kept(self):
        self.assertEqual(self.both.subqueues[1], ["3.1"])
        self.assertIn(1, self.both.from_register)

    def test_position_already_there_is_kept(self):
        for house, point in self.base.points.items():
            self.assertEqual(self.both.points[house], point)


if __name__ == "__main__":
    unittest.main()
