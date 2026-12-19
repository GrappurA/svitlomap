import unittest

from voe.entries import read_entries
from voe.house_list import parse_houses
from voe.normalize import join_lines, normalize


def read(*lines, in_city=True):
    entries, sites = read_entries([normalize(join_lines(lines))], in_city)
    return [(e.name, e.kind, e.houses) for e in entries], sites


class EntriesTest(unittest.TestCase):
    def test_types_with_and_without_spaces(self):
        got, _ = read("вул.Стрілецька 2а, 6, 54-57, Замостянська 1-9а, 24, пров. Литовський 1-2")
        self.assertEqual(got, [("Стрілецька", "вулиця", "2а,6,54-57"),
                               ("Замостянська", None, "1-9а,24"),
                               ("Литовський", "провулок", "1-2")])

    def test_bare_number_before_provulok_is_an_ordinal(self):
        got, _ = read("пров.Стеценка 7-23", "2 пров.Стеценка 1-75, вул. Київська 1-31,38 пров. Литовський 1-2")
        self.assertIn(("Стеценка", "провулок", "7-23"), got)
        self.assertIn(("2-й Стеценка", "провулок", "1-75"), got)
        self.assertIn(("Київська", "вулиця", "1-31,38"), got)

    def test_house_of_a_street_with_no_list_is_not_an_ordinal(self):
        got, _ = read("вул Магістрацька 2 провулок Комунальний 5,8,23")
        self.assertEqual(got[0], ("Магістрацька", "вулиця", "2"))
        self.assertEqual(got[1], ("Комунальний", "провулок", "5,8,23"))

    def test_space_separated_ranges(self):
        got, _ = read("вул. Нахімова 4-34 36-44,45-56")
        self.assertEqual(got, [("Нахімова", "вулиця", "4-34,36-44,45-56")])

    def test_names_with_numbers(self):
        got, _ = read("вул. 20 Березня вул. 600-річчя 7,9,9а")
        self.assertEqual(got, [("20 Березня", "вулиця", None), ("600-річчя", "вулиця", "7,9,9а")])

    def test_shose_after_the_name(self):
        got, _ = read("вул. Миколи Амосова Хмельницьке шосе 2а,4 р-н Сабарова Сабарівське шосе 3")
        self.assertEqual(got, [("Миколи Амосова", "вулиця", None),
                               ("Хмельницьке", "шосе", "2а,4"), ("Сабарівське", "шосе", "3")])

    def test_sites(self):
        got, sites = read('Педуніверситет, ЖК "Набережний квартал 2" ЗОШ№6, ТРЦ Скайпарк '
                          'вул.Замостянська 3-15,5/22')
        self.assertEqual(sites, ["ЗОШ№6", 'ЖК "Набережний квартал 2"', "ТРЦ Скайпарк",
                                 "Педуніверситет"])
        self.assertEqual(got, [("Замостянська", "вулиця", "3-15,5/22")])

    def test_glued_names_and_notes_in_brackets(self):
        got, _ = read("вул Черняховського(ДАЧІ) 6,6а, вул. Київська")
        self.assertEqual(got, [("Черняховського", "вулиця", "6,6а"), ("Київська", "вулиця", None)])

    def test_pyrohove_is_city_but_other_villages_are_not(self):
        got, _ = read("с.Пирогова, вул.Корольова, вул.О.Гончара, вул. Пирогова 157")
        self.assertEqual([g[0] for g in got], ["Корольова", "О. Гончара", "Пирогова"])
        got, _ = read("с.Агрономічне: вул. Мічуріна")
        self.assertEqual(got, [])

    def test_country_cell_reads_only_after_vinnytsia(self):
        got, _ = read("с.Тютьки(Миру) м. Вінниця вул. (Олександрівська.)", in_city=False)
        self.assertEqual([g[0] for g in got], ["Олександрівська."])


class HouseListTest(unittest.TestCase):
    def test_range_is_a_span(self):
        houses = parse_houses("1,6-17,15а,19-27,5/22")
        for key in ("1", "6", "11", "11А", "17", "15А", "20/3", "5/22"):
            self.assertTrue(houses.has(key), key)
        for key in ("2", "18", "28", "1А", "5"):
            self.assertFalse(houses.has(key), key)

    def test_letter_ends(self):
        houses = parse_houses("1-9а")
        self.assertTrue(houses.has("9А") and houses.has("9") and houses.has("1"))
        self.assertFalse(houses.has("10"))

    def test_backwards_range_is_two_houses(self):
        houses = parse_houses("61-5")
        self.assertTrue(houses.has("61") and houses.has("5"))
        self.assertFalse(houses.has("30"))


if __name__ == "__main__":
    unittest.main()
