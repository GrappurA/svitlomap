import unittest

from addresses.town import outside_lviv, postcode_side


def building(item_id, lat, lon, postcode=None):
    tags = {"addr:postcode": postcode} if postcode else {}
    return {"id": item_id, "geometry": [{"lat": lat, "lon": lon}], "tags": tags}


class TownTest(unittest.TestCase):
    def test_postcodes(self):
        self.assertTrue(postcode_side("79019"))
        self.assertFalse(postcode_side("79491"))
        self.assertFalse(postcode_side("81130"))
        self.assertIsNone(postcode_side("8110"))
        self.assertIsNone(postcode_side(None))

    def test_neighbours_decide_for_buildings_without_postcode(self):
        elements = [
            building(1, 49.840, 24.030, "79000"), building(2, 49.841, 24.031, "79000"),
            building(3, 49.8405, 24.0305),                      # among Lviv postcodes
            building(4, 49.780, 23.970, "81130"), building(5, 49.781, 23.971, "81130"),
            building(6, 49.7805, 23.9705),                      # among Sokilnyky postcodes
            building(7, 49.900, 24.200),                        # nothing near: not Lviv
        ]
        self.assertEqual(outside_lviv(elements), {4, 5, 6, 7})


if __name__ == "__main__":
    unittest.main()
