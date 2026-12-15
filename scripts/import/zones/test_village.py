import unittest

from shapely.geometry import Point, Polygon, shape

from zones.projection import Projection
from zones.village import village_lines, zone_features


class VillageZonesTest(unittest.TestCase):
    def test_houses_without_closed_roads_are_coloured_and_fields_stay_plain(self):
        projection = Projection()
        ring = [[23.85, 49.77], [23.87, 49.77], [23.87, 49.78], [23.85, 49.78], [23.85, 49.77]]
        road = {"geometry": [{"lon": 23.855, "lat": 49.775}, {"lon": 23.86, "lat": 49.775}]}
        corners = [(23.857, 49.7752), (23.8572, 49.7752), (23.8572, 49.7753), (23.857, 49.7753)]
        house = Polygon([projection.forward(*corner) for corner in corners])
        features, outside = zone_features(
            village_lines({"boundary": [ring], "roads": [road]}, projection),
            [(house, ["4.2"])], projection)
        self.assertEqual(outside, 0)
        areas = [f for f in features if f["geometry"]["type"] == "Polygon"]
        self.assertEqual({f["properties"]["z"] for f in areas}, {"4.2"})
        covers = lambda lon, lat: any(shape(f["geometry"]).contains(Point(lon, lat)) for f in areas)
        self.assertTrue(covers(23.8571, 49.77525))
        self.assertFalse(covers(23.866, 49.778))


if __name__ == "__main__":
    unittest.main()
