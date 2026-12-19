import unittest

from addresses.buildings import address_of, feature, match_building
from addresses.catalog import build_catalog, street_id
from addresses.seed import house_rows, seed_sql, street_rows
from addresses.streets import key_of

ROWS = [
    ["1.1", "Львів", "Шевченка Т.", "1, 3-А, 5-7"],
    ["2.1", "Львів", "Шевченка Т.", "1"],
    ["3.1", "Львів", "Шевченка Т. (проспект)", "1"],
    ["4.1", "Сокільники", "Шевченка Т.", "9"],
    ["4", "3", "4", "5"],  # repeated table header
]


class CatalogTest(unittest.TestCase):
    def setUp(self):
        self.catalog = build_catalog(ROWS)

    def test_lviv_only_and_types_apart(self):
        self.assertEqual(set(self.catalog.streets), {key_of("Шевченка Т."),
                                                     key_of("Шевченка Т. (проспект)")})
        street = self.catalog.streets[key_of("Шевченка Т.")]
        self.assertEqual(sorted(street.houses), ["1", "3А", "5", "7"])
        self.assertEqual(street.houses["1"]["subqueues"], {"1.1", "2.1"})

    def test_seed_rows(self):
        streets = self.catalog.ordered()
        street = self.catalog.streets[key_of("Шевченка Т.")]
        street.osm_words.update(["тараса", "шевченка"])
        rows = street_rows(streets)
        self.assertIn((street_id(("вулиця", ["шевченка"])), "Шевченка Т.", "вулиця", "тараса шевченка"), rows)
        houses = house_rows(streets)
        sid = street_id(("вулиця", ["шевченка"]))
        self.assertIn((sid, "1", "1", "1.1", None, None), houses)
        self.assertIn((sid, "1", "1", "2.1", None, None), houses)
        self.assertIn((sid, "3-А", "3А", "1.1", None, None), houses)
        self.assertEqual(len(houses), 6)
        self.assertIn("INSERT INTO houses", seed_sql(streets))
        self.assertIn("DELETE FROM houses WHERE city = 'lviv';\n"
                      "DELETE FROM streets WHERE city = 'lviv';\n", seed_sql(streets))
        self.assertIn("INSERT INTO streets (id, name, type, search) VALUES", seed_sql(streets))

    def test_building_match(self):
        street_of = {"вулиця Тараса Шевченка": key_of("Шевченка Т."), "Інша": None}
        one = match_building(("вулиця Тараса Шевченка", "3-А"), street_of, self.catalog)
        self.assertEqual(one.subqueues, ["1.1"])
        several = match_building(("вулиця Тараса Шевченка", "1"), street_of, self.catalog)
        self.assertEqual(several.subqueues, ["1.1", "2.1"])
        missing = match_building(("вулиця Тараса Шевченка", "9"), street_of, self.catalog)
        self.assertEqual((missing.subqueues, missing.reason), ([], "house"))
        self.assertEqual(match_building(("Інша", "1"), street_of, self.catalog).reason, "street")

    def test_address_and_feature(self):
        element = {"id": 5, "tags": {"addr:street": "Х", "addr:housenumber": "1",
                                     "addr:city": "Сокільники"},
                   "geometry": [{"lat": 49.1234567, "lon": 24.1}, {"lat": 49.2, "lon": 24.1},
                                {"lat": 49.2, "lon": 24.2}, {"lat": 49.1234567, "lon": 24.1}]}
        self.assertIsNone(address_of(element))
        item = feature(element, ["1.1"])
        self.assertEqual(item["properties"], {"q": ["1.1"]})
        self.assertEqual(item["geometry"]["coordinates"][0][0], [24.1, 49.12346])
        self.assertEqual(feature(element, [])["properties"], {})


if __name__ == "__main__":
    unittest.main()
