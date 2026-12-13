import unittest

from places.locate import BuildingIndex, map_places


def building(lon, lat, q, size=0.0002):
    ring = [[lon, lat], [lon + size, lat], [lon + size, lat + size], [lon, lat + size], [lon, lat]]
    return {"properties": {"q": q} if q else {}, "geometry": {"coordinates": [ring]}}


class LocateTest(unittest.TestCase):
    def test_containing_building_wins_over_a_nearer_outline(self):
        index = BuildingIndex([building(24.0, 49.8, ["1.1"]), building(24.00021, 49.8, ["2.1"])])
        self.assertEqual(index.subqueues_at(49.8001, 24.00019), ["1.1"])

    def test_nearest_within_30_metres(self):
        index = BuildingIndex([building(24.0, 49.8, ["1.1"]), building(24.0008, 49.8, ["2.1"])])
        self.assertEqual(index.subqueues_at(49.8001, 24.0003), ["1.1"])
        self.assertEqual(index.subqueues_at(49.8001, 24.0007), ["2.1"])
        self.assertEqual(index.subqueues_at(49.8006, 24.0001), [])  # about 44 m north

    def test_inside_an_unmatched_building_is_unknown(self):
        index = BuildingIndex([building(24.0, 49.8, None), building(24.0003, 49.8, ["3.2"])])
        self.assertEqual(index.subqueues_at(49.8001, 24.0001), [])
        self.assertEqual(index.subqueues_at(49.8001, 24.00025), ["3.2"])  # between the two

    def test_neighbour_across_a_cell_border(self):
        index = BuildingIndex([building(24.0007, 49.8, ["4.1"])])
        self.assertEqual(index.subqueues_at(49.8001, 24.00105), ["4.1"])

    def test_map_place(self):
        place = {"id": "osm:node/1", "name": "Кава", "names": ["Кава"], "category": "cafe",
                 "lat": 49.8001, "lon": 24.0001, "opening_hours": "24/7", "source": "osm"}
        entry = map_places([place], BuildingIndex([building(24.0, 49.8, ["1.2"])]))[0]
        self.assertEqual(entry, {
            "id": "osm:node/1", "name": "Кава", "category": "cafe", "lat": 49.8001,
            "lon": 24.0001, "openingHours": "24/7", "source": "osm", "subqueues": ["1.2"],
            "generator": False})


if __name__ == "__main__":
    unittest.main()
