import unittest

from frankivsk.area import inside, rings_by_role
from frankivsk.pdf_rows import address_rows


def square(first_id, low, high):
    corners = [(low, low), (high, low), (high, high), (low, high)]
    nodes = [{"type": "node", "id": first_id + i, "lon": x, "lat": y}
             for i, (x, y) in enumerate(corners)]
    ids = [n["id"] for n in nodes]
    return nodes + [{"type": "way", "id": first_id, "nodes": ids + ids[:1]}]


class AreaTest(unittest.TestCase):
    def test_enclave_is_outside(self):
        relation = {"type": "relation", "id": 7, "members": [
            {"type": "way", "ref": 10, "role": "outer"},
            {"type": "way", "ref": 20, "role": "inner"}]}
        rings = rings_by_role(square(10, 0, 10) + square(20, 4, 6) + [relation], 7)
        self.assertTrue(inside(rings, 2, 2.5))
        self.assertFalse(inside(rings, 5, 5.5))
        self.assertFalse(inside(rings, 11, 2))


class RowsTest(unittest.TestCase):
    HEADER = ["Черга", "Підчерга", "Район", "Населений пункт", "Вулиця", "Будинки"]

    def test_reads_rows_and_joins_wrapped_cells(self):
        rows = [self.HEADER,
                ["1", "2", "Івано-\nФранківський", "Івано-Франківськ", "Довга", "1,\n2"]]
        self.assertEqual(address_rows(rows, "1.2"), [["1.2", "Івано-Франківськ", "Довга", "1, 2"]])

    def test_wrong_subqueue_or_layout_stops_the_import(self):
        with self.assertRaises(ValueError):
            address_rows([["1", "1", "", "Т", "В", "1"]], "1.2")
        with self.assertRaises(ValueError):
            address_rows([["1", "1", "Т", "В", "1"]], "1.1")


if __name__ == "__main__":
    unittest.main()
