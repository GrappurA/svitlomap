import unittest

from common.cities import CITIES, box_sql, inside_box


class Cities(unittest.TestCase):
    def test_boxes_do_not_overlap(self):
        boxes = [c.box for c in CITIES.values()]
        for i, a in enumerate(boxes):
            for b in boxes[i + 1:]:
                self.assertTrue(a[2] < b[0] or b[2] < a[0] or a[3] < b[1] or b[3] < a[1])

    def test_each_centre_is_in_its_box(self):
        for city in CITIES.values():
            self.assertTrue(inside_box(city.box, city.centre[1], city.centre[0]))

    def test_box_sql(self):
        self.assertEqual(box_sql((1, 2, 3, 4)), "lat BETWEEN 2 AND 4 AND lon BETWEEN 1 AND 3")


if __name__ == "__main__":
    unittest.main()
