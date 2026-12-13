import unittest

from addresses.buildings import BuildingMatch
from addresses.catalog import build_catalog
from addresses.coords import house_points
from addresses.search_file import search_streets
from addresses.seed import house_rows
from addresses.streets import key_of


def square(lon, lat, size=0.0002):
    return [[lon, lat], [lon + size, lat], [lon + size, lat + size], [lon, lat + size], [lon, lat]]


class CoordsTest(unittest.TestCase):
    def setUp(self):
        self.catalog = build_catalog([["1.1", "Львів", "Зелена", "1, 2, 3"]])
        self.street = self.catalog.streets[key_of("Зелена")]

    def match(self, keys, reason="ok"):
        return BuildingMatch(self.street, keys, ["1.1"], reason)

    def test_single_house_building_wins_then_the_larger(self):
        points = house_points([
            (self.match(["1", "2"]), 1, square(24.5, 49.5, 0.001)),
            (self.match(["1"]), 2, square(24.0, 49.8)),
            (self.match(["1"]), 3, square(24.1, 49.9, 0.0004)),
            (self.match(["3"], reason="house"), 4, square(24.0, 49.8)),
        ])
        self.assertEqual(points[(self.street.key, "1")], (49.9002, 24.1002))
        self.assertEqual(points[(self.street.key, "2")], (49.5005, 24.5005))
        self.assertNotIn((self.street.key, "3"), points)

    def test_house_rows_carry_the_point(self):
        rows = house_rows(self.catalog.ordered(), {(self.street.key, "1"): (49.8, 24.0)})
        self.assertEqual([row[4:] for row in rows], [(49.8, 24.0), (None, None), (None, None)])

    def test_streets_in_ukrainian_order(self):
        catalog = build_catalog([["1.1", "Львів", name, "1"]
                                 for name in ("Яворна", "Івана", "Ярова", "Енергетична", "Єрошенка")])
        entries = search_streets(catalog.ordered())
        self.assertEqual([e["name"] for e in entries],
                         ["Енергетична", "Єрошенка", "Івана", "Яворна", "Ярова"])
        self.assertEqual(sorted(entries[0]), ["id", "name", "search", "type"])


if __name__ == "__main__":
    unittest.main()
