import unittest

from addresses.streets import key_of
from poltava.rows import Row, rows_of, whole_village_rows

MAIN, VILLAGE = "Полтава", "Щербані"
KNOWN = {MAIN: {key_of(n) for n in ("вулиця Шведська", "провулок Шведський", "провулок Моторний",
                                    "вулиця Супрунівська", "провулок Супрунівська")},
         VILLAGE: {key_of("вулиця Садова"), key_of("вулиця Шведська")}}


def entry(street, kind=None, place=MAIN, subqueue="1.1", **more):
    return {"settlement": place, "type": kind, "street": street, "subqueue": subqueue, **more}


def read(whole=(), houses=(), ranges=(), merged=None):
    return rows_of({"whole_streets": whole, "houses": houses, "ranges": ranges}, KNOWN, MAIN, merged)


class Rows(unittest.TestCase):
    def test_missing_type_comes_from_the_only_such_street(self):
        self.assertEqual(read(whole=[entry("Моторний")]), ([Row(MAIN, "провулок Моторний", "", "1.1")], []))

    def test_two_streets_of_that_name_are_ambiguous(self):
        rows, doubts = read(whole=[entry("Супрунівська")])
        self.assertEqual((rows, [d.street for d in doubts]), ([], ["Супрунівська"]))

    def test_a_range_gives_its_two_ends(self):
        rows, _ = read(ranges=[{**entry("Шведська", "вулиця"), "from": "18", "to": "28"}])
        self.assertEqual([r.houses for r in rows], ["18", "28"])

    def test_doubtful_settlement_is_where_the_street_exists(self):
        rows, doubts = read(houses=[entry("Моторний", place=VILLAGE, house="9", settlement_doubt=True),
                                    entry("Садова", "вулиця", place=VILLAGE, house="2", settlement_doubt=True)])
        self.assertEqual([(r.settlement, r.street) for r in rows],
                         [(MAIN, "провулок Моторний"), (VILLAGE, "вулиця Садова")])
        self.assertEqual(doubts, [])

    def test_doubtful_settlement_with_no_such_street_colours_nothing(self):
        rows, doubts = read(houses=[entry("Нова", "вулиця", place=VILLAGE, house="9", settlement_doubt=True)])
        self.assertEqual((rows, {d.settlement for d in doubts}), ([], {MAIN, VILLAGE}))

    def test_a_street_of_both_follows_its_block(self):
        def places(*names):
            rows, _ = read(houses=[entry(n, place=VILLAGE, house="9", settlement_doubt=True) for n in names])
            return [r.settlement for r in rows]
        self.assertEqual(places("Шведська"), [])
        self.assertEqual(places("Шведська", "Садова"), [VILLAGE, VILLAGE])
        self.assertEqual(places("Шведська", "Моторний"), [MAIN, MAIN])
        self.assertEqual(places("Шведська", "Садова", "Моторний"), [VILLAGE, MAIN])

    def test_a_suburb_listed_apart_is_the_city(self):
        rows, _ = read(whole=[entry("Моторний", place="Дублянщина", settlement_doubt=True)],
                       merged={"Дублянщина": MAIN})
        self.assertEqual(rows[0].settlement, MAIN)


class Villages(unittest.TestCase):
    DATA = {"whole_settlements": [{"settlement": VILLAGE, "subqueue": "1.2"}]}

    def test_every_street_of_a_whole_village(self):
        self.assertEqual(whole_village_rows(self.DATA, [], [], {VILLAGE: {"вулиця Садова"}}, MAIN),
                         [Row(VILLAGE, "вулиця Садова", "", "1.2")])

    def test_not_when_part_of_it_is_elsewhere(self):
        beside = [Row(VILLAGE, "вулиця Садова", "3", "3.1")]
        self.assertEqual(whole_village_rows(self.DATA, beside, [], {VILLAGE: {"вулиця Садова"}}, MAIN), [])


if __name__ == "__main__":
    unittest.main()
