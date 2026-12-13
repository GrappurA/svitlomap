import unittest

from places import osm, overture
from places.categories import from_overture


def element(**tags):
    return {"type": "way", "id": 7, "center": {"lat": 49.8, "lon": 24.0}, "tags": tags}


def row(**changes):
    base = {"id": "a", "name": "Кава", "category": "coffee_shop", "leaf": "coffee_shop",
            "confidence": 0.9, "operating_status": None, "lon": 24.0, "lat": 49.8}
    return {**base, **changes}


class OsmTest(unittest.TestCase):
    def test_named_place(self):
        places, _ = osm.parse([element(amenity="cafe", name="Кава", opening_hours="24/7")])
        self.assertEqual(places[0]["id"], "osm:way/7")
        self.assertEqual(places[0]["opening_hours"], "24/7")
        self.assertFalse(places[0]["closed"])

    def test_unnamed_is_skipped_and_counted(self):
        places, skipped = osm.parse([element(amenity="cafe")])
        self.assertEqual((places, skipped), ([], {"unnamed": 1}))

    def test_closed_is_flagged(self):
        places, _ = osm.parse([element(amenity="cafe", name="X", closed="yes")])
        self.assertTrue(places[0]["closed"])


class OvertureTest(unittest.TestCase):
    def test_categories(self):
        self.assertEqual(from_overture("casual_eatery", "bakery"), "cafe")
        self.assertEqual(from_overture("casual_eatery", "gastropub"), "bar")
        self.assertEqual(from_overture("lounge", "lounge"), "bar")
        self.assertIsNone(from_overture("hotel", "hotel"))

    def test_sweet_shops_and_delis_are_dropped(self):
        for leaf in ("candy_store", "dessert_shop", "chocolatier", "ice_cream_shop", "delicatessen"):
            self.assertIsNone(from_overture("casual_eatery", leaf, "Ласощі"), leaf)
        self.assertEqual(from_overture("casual_eatery", "candy_store", "Кондитерська-пекарня"), "cafe")

    def test_filters_and_order(self):
        places, junk = overture.parse([
            row(id="low", confidence=0.4),
            row(id="shut", operating_status="permanently_closed"),
            row(id="junk", name="Пасічна 171"),
            row(id="b", confidence=0.5),
            row(id="c", confidence=0.8),
        ])
        self.assertEqual([p["id"] for p in places], ["overture:c", "overture:b"])
        self.assertEqual([j[2] for j in junk], ["junk"])


if __name__ == "__main__":
    unittest.main()
