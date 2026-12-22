import unittest

from addresses.answers import Answer
from addresses.answers_file import with_answer_streets
from addresses.catalog import build_catalog
from addresses.colour import Colouring
from addresses.overlay import overlay

OSM = "вулиця Б. Хмельницького"


def square(building_id, lon):
    corners = [(lon, 49.0), (lon + 0.001, 49.0), (lon + 0.001, 49.001), (lon, 49.001)]
    return {"id": building_id, "geometry": [{"lon": x, "lat": y} for x, y in corners]}


class OverlayTest(unittest.TestCase):
    def setUp(self):
        self.catalog = build_catalog([["2.1", "Львів", "Богдана Хмельницького", "2"]])
        self.street_of = with_answer_streets({OSM: None})
        self.elements = [square(1, 24.0), square(2, 24.01), square(3, 24.02)]
        self.coloured = Colouring()
        self.coloured.subqueues = {1: ["2.1"]}

    def run_overlay(self, *answers):
        return overlay(answers, self.coloured, self.street_of, self.catalog, self.elements)

    def houses(self):
        return self.catalog.streets[self.street_of[OSM]].houses

    def test_grey_building_and_house_are_added(self):
        self.assertEqual(self.run_overlay(Answer(OSM, "27а", "3.1", [2])), ({2}, set()))
        self.assertEqual(self.coloured.subqueues, {1: ["2.1"], 2: ["3.1"]})
        self.assertEqual(self.houses()["27А"], {"display": "27-А", "subqueues": {"3.1"}})
        self.assertEqual(self.coloured.points[self.street_of[OSM], "27А"], (49.0005, 24.0105))

    def test_coloured_building_is_left_alone(self):
        self.assertEqual(self.run_overlay(Answer(OSM, "27а", "3.1", [1])), (set(), {1}))
        self.assertEqual(self.coloured.subqueues, {1: ["2.1"]})
        self.assertNotIn("27А", self.houses())

    def test_two_addresses_of_one_building(self):
        self.run_overlay(Answer(OSM, "4", "3.1", [2]), Answer(OSM, "6", "4.1", [2]))
        self.assertEqual(self.coloured.subqueues[2], ["3.1", "4.1"])

    def test_house_the_pdf_agrees_on_is_coloured(self):
        self.run_overlay(Answer(OSM, "2", "2.1", [2]))
        self.assertEqual(self.coloured.subqueues[2], ["2.1"])
        self.assertEqual(self.houses()["2"]["subqueues"], {"2.1"})
        self.assertIn((self.street_of[OSM], "2"), self.coloured.points)

    def test_house_the_pdf_differs_on_stops(self):
        with self.assertRaises(ValueError):
            self.run_overlay(Answer(OSM, "2", "3.1", [2]))

    def test_unknown_street_stops(self):
        with self.assertRaises(ValueError):
            self.run_overlay(Answer("вулиця Лісна", "4", "3.1", [2]))

    def test_no_answers_change_nothing(self):
        self.assertEqual(self.run_overlay(), (set(), set()))
        self.assertEqual((self.coloured.subqueues, self.coloured.points), ({1: ["2.1"]}, {}))


if __name__ == "__main__":
    unittest.main()
