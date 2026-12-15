import unittest

from villages.osm_map import boundary_rings, join_ways, merge_answers, split_layers, tiles


class OsmMapTest(unittest.TestCase):
    def test_ways_join_in_any_order_and_direction(self):
        self.assertEqual(join_ways([[1, 2], [4, 3, 2], [4, 1]]), [[1, 2, 3, 4, 1]])
        self.assertEqual(join_ways([[1, 2, 3, 1], [7, 8, 9, 7]]), [[1, 2, 3, 1], [7, 8, 9, 7]])
        with self.assertRaises(ValueError):
            join_ways([[1, 2], [2, 3]])

    def test_boundary_with_an_unknown_role_stops(self):
        way = {"type": "way", "id": 5, "nodes": [1, 2, 3, 1]}
        nodes = [{"type": "node", "id": n, "lon": n, "lat": n * 10} for n in (1, 2, 3)]
        relation = {"type": "relation", "id": 9,
                    "members": [{"type": "way", "ref": 5, "role": "outer"}]}
        rings = boundary_rings([way, relation, *nodes], 9)
        self.assertEqual(rings, [[[1, 10], [2, 20], [3, 30], [1, 10]]])
        relation["members"][0]["role"] = "inner"
        with self.assertRaises(ValueError):
            boundary_rings([way, relation, *nodes], 9)

    def test_tiles_cover_the_box(self):
        boxes = tiles((0, 0, 2.5, 1), 1)
        self.assertEqual(boxes, [(0, 0, 1, 1), (1, 0, 2, 1), (2, 0, 2.5, 1)])

    def test_layers(self):
        nodes = [{"type": "node", "id": n, "lon": n, "lat": n} for n in (1, 2, 3)]
        cafe = {"type": "node", "id": 4, "lon": 1, "lat": 1, "tags": {"amenity": "cafe"}}
        house = {"type": "way", "id": 1, "nodes": [1, 2, 3, 1], "tags": {"building": "yes"}}
        road = {"type": "way", "id": 2, "nodes": [1, 2], "tags": {"highway": "residential"}}
        path = {"type": "way", "id": 3, "nodes": [1, 2], "tags": {"highway": "footway"}}
        layers = split_layers(merge_answers([[*nodes, cafe, house], [house, road, path]]))
        self.assertEqual({k: [e["id"] for e in v] for k, v in layers.items()},
                         {"buildings": [1], "roads": [2], "places": [4]})
        self.assertEqual(layers["roads"][0]["geometry"], [{"lat": 1, "lon": 1}, {"lat": 2, "lon": 2}])


if __name__ == "__main__":
    unittest.main()
