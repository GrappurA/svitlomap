import unittest

from addresses.streets import key_of
from citylist.colour import match_outline
from citylist.plans import street_plans
from poltava.official import full_name, settle_type
from poltava.rows import Row
from poltava.whole import CLEAN, CONTRADICTED, DOUBTED, SPLIT, spread, verdicts

STREET = "вулиця Садова"
KEY = key_of(STREET)


def row(subqueue, houses="", street=STREET):
    return Row("Полтава", street, houses, subqueue)


def run(rows, numbers, doubts=(), allowed=(CLEAN,)):
    """(verdict, {number: підчерги}) of one street with these OSM houses."""
    keys = {KEY: None}
    plans, _ = street_plans(rows, keys)
    found = verdicts(rows, doubts, keys)
    spread([(None, None, "Полтава", [(STREET, n)]) for n in numbers], plans, found, allowed)
    return found.get(KEY, (None,))[0], {n: match_outline([(STREET, n)], plans)[0] for n in numbers}


class Whole(unittest.TestCase):
    def test_a_street_without_houses_is_all_its_houses(self):
        self.assertEqual(run([row("1.1")], ["1", "2а"]), (CLEAN, {"1": ["1.1"], "2а": ["1.1"]}))

    def test_whole_under_two_colours_nothing_even_named(self):
        self.assertEqual(run([row("1.1"), row("3.1"), row("3.1", "2")], ["1", "2"]),
                         (CONTRADICTED, {"1": [], "2": []}))

    def test_houses_elsewhere_leave_only_the_named_ones(self):
        self.assertEqual(run([row("1.1"), row("3.1", "2")], ["1", "2"]), (SPLIT, {"1": [], "2": ["3.1"]}))

    def test_houses_named_under_the_same_subqueue_change_nothing(self):
        self.assertEqual(run([row("1.1"), row("1.1", "2")], ["1", "2"])[0], CLEAN)

    def test_an_ambiguous_entry_elsewhere_casts_doubt(self):
        self.assertEqual(run([row("1.1")], ["1"], [row("3.1", street="Садова")]), (DOUBTED, {"1": []}))
        self.assertEqual(run([row("1.1")], ["1"], [row("1.1", street="Садова")])[0], CLEAN)
        self.assertEqual(run([row("1.1")], ["1"], [row("3.1", street="Лісова")])[0], CLEAN)

    def test_houses_only_never_spread(self):
        self.assertEqual(run([row("1.1", "5")], ["5", "7"]), (None, {"5": ["1.1"], "7": []}))

    def test_corpus_whatever_the_order(self):
        for numbers in (["18 к1", "18/2"], ["18/2", "18 к1"]):
            self.assertEqual(set(map(tuple, run([row("1.1")], numbers)[1].values())), {("1.1",)})


class Types(unittest.TestCase):
    STREETS = {key_of("провулок Моторний"), key_of("вулиця Лісова"), key_of("провулок Лісова")}

    def test_settle(self):
        self.assertEqual(settle_type(None, False, "Моторний", self.STREETS), "провулок")
        self.assertEqual(settle_type("вулиця", True, "Моторний", self.STREETS), "провулок")
        self.assertEqual(settle_type("вулиця", False, "Моторний", self.STREETS), "вулиця")
        self.assertIsNone(settle_type(None, False, "Лісова", self.STREETS))

    def test_official_name(self):
        self.assertEqual(full_name("бул. Боровиковського"), "бульвар Боровиковського")


if __name__ == "__main__":
    unittest.main()
