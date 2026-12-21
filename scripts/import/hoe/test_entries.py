import unittest

from hoe import report
from hoe.check import differences
from hoe.entries import read_entries


def row(street, houses, queue="1.1", settlement="Антонівці"):
    return (1, [settlement, street, houses, f"{queue}. підчерга"])


class EntriesTest(unittest.TestCase):
    def test_one_entry_per_house_without_exact_repeats(self):
        got = read_entries([row("вул. Садова", "1, 1, 2"), row("вул. Садова", "2")])
        self.assertEqual([e["house"] for e in got], ["1", "2"])
        self.assertEqual(got[0], {"settlement": "Антонівці", "street": "вул. Садова",
                                  "house": "1", "subqueue": "1.1"})

    def test_row_without_street_is_an_error(self):
        with self.assertRaises(ValueError):
            read_entries([row("", "1")])


class ReportTest(unittest.TestCase):
    def test_house_under_two_subqueues(self):
        entries = read_entries([row("вул. Садова", "2а, 3"), row("вул. Садова", "2А", "3.1"),
                                row("пров. Садова", "3", "3.1")])
        self.assertEqual(report.conflicts(entries), [{
            "settlement": "Антонівці", "street": "вул. Садова", "house": "2А",
            "subqueues": ["1.1", "3.1"]}])

    def test_odd_numbers_are_reported_not_removed(self):
        entries = read_entries([row("вул. Центральна", "68, 69, 334, 378")])
        self.assertEqual(len(entries), 4)
        self.assertEqual([(o["house"], o["below"]) for o in report.odd_numbers(entries)],
                         [("334", 69), ("378", 69)])

    def test_parts_that_are_not_houses(self):
        entries = read_entries([row("вул. Подільська", '16/1, 36А, 5Є, 17"З", 9А к.1, оп 217')])
        self.assertEqual([e["house"] for e in report.not_houses(entries)], ["оп 217"])


class CheckTest(unittest.TestCase):
    def test_spaces_do_not_count(self):
        pdf = [row("вул. Львів-\nЗнам’янка", "11,\n13")]
        xlsx = [["Антонівці", "вул. Львів-Знам’янка", " 11, 13", "1.1. підчерга"]]
        self.assertEqual(differences(pdf, xlsx), [])
        xlsx[0][2] = " 11.13"
        self.assertEqual(len(differences(pdf, xlsx)), 1)

    def test_missing_row_is_an_error(self):
        with self.assertRaises(ValueError):
            differences([row("вул. Садова", "1")], [])


if __name__ == "__main__":
    unittest.main()
