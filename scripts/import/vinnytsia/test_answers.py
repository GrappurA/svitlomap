import unittest

from addresses.streets import key_of
from vinnytsia.answers import add_answers, read_answers
from vinnytsia.city import building_subqueues, street_plans
from vinnytsia.street_match import OsmStreets
from voe.parse import Row

HEADER = "city,street,house,status,queue,dates,note,ok,error"
STREETS = ["Соборна вулиця", "Садовського вулиця", "Хмельницьке шосе"]


def read(*rows):
    return read_answers([HEADER, *rows])


def answer(street, house, queue, city="Вінниця"):
    return f"{city},{street},{house},outage,{queue},,,True,"


class ReadTest(unittest.TestCase):
    def test_one_two_and_no_subqueue(self):
        got = read(answer("Соборна вулиця", "78-а", "2.2"), answer("Соборна вулиця", "5", "5.1;2.2"),
                   answer("Соборна вулиця", "6", ""))
        street = key_of("Соборна вулиця")
        self.assertEqual(got.houses, {(street, "78А"): ("2.2",), (street, "5"): ("2.2", "5.1")})
        self.assertEqual((got.rows, got.empty, got.rejected), (3, 1, []))

    def test_a_quoted_comma_also_parts_two(self):
        got = read(answer("Соборна вулиця", "5", '"6.2,2.1"'))
        self.assertEqual(list(got.houses.values()), [("2.1", "6.2")])

    def test_bad_rows_are_reported_by_line(self):
        got = read(answer("Соборна вулиця", "1", "7.1"), answer("Соборна вулиця", "б/н", "1.1"),
                   answer("Соборна вулиця", "1", "1.1", city="Стрижавка"))
        self.assertEqual([line for line, _ in got.rejected], [2, 3, 4])
        self.assertEqual(got.houses, {})

    def test_repeats_are_fine_contradictions_stop(self):
        row = answer("Соборна вулиця", "1", "1.1")
        self.assertEqual(len(read(row, row).houses), 1)
        with self.assertRaises(ValueError):
            read(row, answer("Соборна вулиця", "1", "1.2"))

    def test_wrong_header_stops(self):
        with self.assertRaises(ValueError):
            read_answers(["street,house", "Соборна вулиця,1"])


class AddTest(unittest.TestCase):
    def setUp(self):
        rows = [Row("vinnytsia", "1.1", "Соборна", "вулиця", "1,3", None),
                Row("vinnytsia", "4.1", "Хм.", "шосе", None, None)]
        self.plans, _ = street_plans(rows, OsmStreets(STREETS))
        self.keys = {key_of(name) for name in STREETS}

    def add(self, *rows):
        return add_answers(self.plans, read(*rows), self.keys)

    def of(self, street, house):
        return building_subqueues((street, house), self.plans)[0]

    def test_new_street_colours_only_the_answered_house(self):
        self.add(answer("вулиця Садовського", "10", "2.2;5.1"))
        self.assertEqual(self.of("Садовського вулиця", "10"), ["2.2", "5.1"])
        self.assertEqual(self.of("Садовського вулиця", "12"), [])

    def test_unlisted_house_on_a_listed_street(self):
        self.add(answer("Соборна вулиця", "7", "3.2"))
        self.assertEqual(self.of("Соборна вулиця", "7"), ["3.2"])
        self.assertEqual(self.of("Соборна вулиця", "1"), ["1.1"])
        self.assertEqual(self.of("Соборна вулиця", "9"), [])

    def test_pdf_wins_and_the_difference_is_reported(self):
        lines = self.add(answer("Соборна вулиця", "3", "6.2"), answer("Хмельницьке шосе", "8", "6.2"))
        self.assertEqual(self.of("Соборна вулиця", "3"), ["1.1"])
        self.assertEqual(self.of("Хмельницьке шосе", "8"), ["4.1"])
        self.assertEqual(sum("differs" in line for line in lines), 2)

    def test_street_unknown_to_osm_is_left_out(self):
        lines = self.add(answer("вулиця Немає", "1", "1.1"))
        self.assertNotIn(key_of("вулиця Немає"), self.plans)
        self.assertIn("street not in OSM", lines[-1])


if __name__ == "__main__":
    unittest.main()
