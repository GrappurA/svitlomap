import unittest

from citylist.houses import parse_houses
from khmelnytskyi.agreement import agreement
from khmelnytskyi.names import house_text, listed_display, street_name
from khmelnytskyi.rows import house_queues, to_rows


def entry(street, house, queue="1.1", settlement="Хмельницький"):
    return {"settlement": settlement, "street": street, "house": house, "subqueue": queue}


class NamesTest(unittest.TestCase):
    def test_types_are_written_in_full(self):
        self.assertEqual(street_name("вул. Франка І."), "вулиця Франка І.")
        self.assertEqual(street_name("пров. 1-й Мирний"), "провулок 1-й Мирний")
        self.assertEqual(street_name("пр. Миру"), "проспект Миру")
        self.assertEqual(street_name("бул. Шевченка"), "бульвар Шевченка")

    def test_ordinal_written_last_goes_first(self):
        self.assertEqual(street_name("проїзд Кришталевий 3-й"), "проїзд 3-й Кришталевий")

    def test_vul_is_dropped_before_another_type(self):
        self.assertEqual(street_name("вул. Львівське шосе"), "Львівське шосе")
        self.assertEqual(street_name("вул. Вінницьке шоссе"), "Вінницьке шосе")
        self.assertEqual(street_name("шоссе Львівське"), "шосе Львівське")

    def test_corpus_and_entrance(self):
        self.assertEqual(house_text("3 корп.1"), "3/1")
        self.assertEqual(house_text("16Б корп.2"), "16Б/2")
        self.assertEqual(house_text("2Д к.1"), "2Д/1")
        self.assertEqual(house_text("1А К1"), "1А/1")
        self.assertEqual(house_text("3/2В кор.1"), "3/2В")
        self.assertEqual(house_text("18/2 п.1"), "18/2")
        self.assertEqual(house_text("6/2В буд.4"), "6/2В")
        self.assertEqual(house_text("16/1"), "16/1")

    def test_result_reads_as_a_house(self):
        self.assertEqual(parse_houses(house_text("16Б корп.2")).exact, {"16Б/2"})


class DisplayTest(unittest.TestCase):
    def test_listed_only_streets_look_like_the_rest(self):
        self.assertEqual(listed_display("вулиця Миру"), "Миру")
        self.assertEqual(listed_display("провулок 1-й Мирний"), "Мирний пров. 1-й")
        self.assertEqual(listed_display("бульвар Шевченка"), "Шевченка бульвар")


class RowsTest(unittest.TestCase):
    def test_one_row_per_street_and_subqueue(self):
        rows = to_rows([entry("вул. Миру", "1"), entry("вул. Миру", "2"),
                        entry("вул. Миру", "2", "3.1")])
        self.assertEqual([(r.street, r.houses, r.subqueue) for r in rows],
                         [("вулиця Миру", "1, 2", "1.1"), ("вулиця Миру", "2", "3.1")])

    def test_agreement(self):
        ours = house_queues([entry("вул. Миру", "1"), entry("вул. Миру", "2"),
                             entry("вул. Миру", "2", "3.1"), entry("вул. Миру", "3")])
        theirs = house_queues([entry("вул. Миру", "1"), entry("вул. Миру", "2", "3.1"),
                               entry("вул. Миру", "3", "4.2"), entry("вул. Миру", "9")])
        self.assertEqual(agreement(ours, theirs),
                         {"shared": 3, "same": 1, "within": 2, "overlap": 2, "other": 1})


if __name__ == "__main__":
    unittest.main()
