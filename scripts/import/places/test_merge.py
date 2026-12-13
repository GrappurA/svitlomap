import unittest

from places.merge import merge

# About 0.001 degrees of latitude is 110 m.


def place(place_id, name, lat=49.8, closed=False):
    return {"id": place_id, "names": [name], "lat": lat, "lon": 24.0, "closed": closed}


def ids(places):
    return [p["id"] for p in places]


class MergeTest(unittest.TestCase):
    def test_same_spot_is_a_duplicate_whatever_the_name(self):
        merged, duplicates = merge([place("o", "Alpha")], [place("v", "Зовсім інше", 49.8001)])
        self.assertEqual((ids(merged), duplicates), (["o"], 1))

    def test_similar_name_nearby_across_alphabets(self):
        merged, _ = merge([place("o", "Кредо")], [place("v", "Kredo Cafe", 49.801)])
        self.assertEqual(ids(merged), ["o"])

    def test_different_name_nearby_stays(self):
        merged, _ = merge([place("o", "Alpha")], [place("v", "Омега", 49.801)])
        self.assertEqual(ids(merged), ["o", "v"])

    def test_overture_duplicates_of_each_other(self):
        merged, duplicates = merge([], [place("v1", "Кава"), place("v2", "Кава", 49.801)])
        self.assertEqual((ids(merged), duplicates), (["v1"], 1))

    def test_closed_osm_place_hides_its_twin(self):
        merged, _ = merge([place("o", "Pizza", closed=True)], [place("v", "Pizza")])
        self.assertEqual(merged, [])


if __name__ == "__main__":
    unittest.main()
