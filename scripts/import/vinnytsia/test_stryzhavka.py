import unittest

from addresses.streets import key_of
from vinnytsia.colour import colour_town
from vinnytsia.nearest_road import METRES_PER_DEGREE, Metres, NearestStreet
from vinnytsia.report import Coverage
from vinnytsia.stryzhavka import listed_roads, street_subqueues
from voe.parse import Row

LAT = 49.31
NORTH_M = 1 / METRES_PER_DEGREE  # degrees of latitude per metre


def road(name, lat):
    return {"tags": {"name": name},
            "geometry": [{"lon": 28.47, "lat": lat}, {"lon": 28.49, "lat": lat}]}


def building(building_id, lat, street=None):
    d = 5e-5
    ring = [[28.48, lat], [28.48 + d, lat], [28.48 + d, lat + d], [28.48, lat + d], [28.48, lat]]
    tags = {"addr:street": street} if street else {}
    return {"id": building_id, "tags": tags,
            "geometry": [{"lon": x, "lat": y} for x, y in ring]}, ring


class StryzhavkaTest(unittest.TestCase):
    def setUp(self):
        rows = [Row("stryzhavka", "1.1", "Молодіжна", None, None),
                Row("stryzhavka", "4.1", "Молодіжна", None, None),
                Row("stryzhavka", "4.1", "Садова", None, None),
                Row("stryzhavka", "4.1", "Сєдова", None, None)]
        roads = [road("вулиця Молодіжна", LAT), road("Садова вулиця", LAT + 200 * NORTH_M),
                 road("вулиця Незгадана", LAT + 100 * NORTH_M)]
        self.plan, self.missing = street_subqueues(rows, [r["tags"]["name"] for r in roads])
        self.nearest = NearestStreet(listed_roads(roads, self.plan), Metres(28.48, LAT))

    def test_plan_and_missing(self):
        self.assertEqual(self.plan[key_of("вулиця Молодіжна")], {"1.1", "4.1"})
        self.assertEqual(self.missing, [("Сєдова", None)])

    def test_39_metres_in_41_out(self):
        self.assertEqual(self.nearest.find(28.48, LAT + 39 * NORTH_M), key_of("вулиця Молодіжна"))
        self.assertIsNone(self.nearest.find(28.48, LAT + 41 * NORTH_M))

    def test_nearest_listed_street_wins(self):
        self.assertEqual(self.nearest.find(28.48, LAT + 170 * NORTH_M), key_of("Садова вулиця"))

    def test_two_subqueues_and_own_address(self):
        cov = Coverage()
        near = building(1, LAT + 10 * NORTH_M)
        addressed = building(2, LAT + 100 * NORTH_M, "Садова вулиця")
        far = building(3, LAT + 100 * NORTH_M)
        outlines = [(e, ring, (28.48, e["geometry"][0]["lat"])) for e, ring in (near, addressed, far)]
        features = colour_town(outlines, self.plan, self.nearest, cov)
        self.assertEqual([f["properties"].get("q") for f in features],
                         [["1.1", "4.1"], ["4.1"], None])
        self.assertEqual((cov.stryzhavka, cov.stryzhavka_coloured, cov.stryzhavka_several,
                          cov.stryzhavka_by_address), (3, 2, 1, 1))


if __name__ == "__main__":
    unittest.main()
