import unittest

from poe.entries import Reader
from poe.normalize import join_lines, normalize


def read(*lines):
    reader = Reader().read(normalize(join_lines(lines)))
    return [(e.name, e.kind, e.houses + e.ranges) for e in reader.entries], reader.unread


class EntriesTest(unittest.TestCase):
    def test_separators_between_street_and_houses(self):
        got, unread = read("вул.Грабчака, 11, 2/1; Залізна, 10, 13г. Баленка-18,18г, Вербова17,17а, "
                           "Лазурна 26 28")
        self.assertEqual([(n, h) for n, _, h in got], [
            ("Грабчака", ["11", "2/1"]), ("Залізна", ["10", "13г"]), ("Баленка", ["18", "18г"]),
            ("Вербова", ["17", "17а"]), ("Лазурна", ["26", "28"])])
        self.assertEqual(unread, [])

    def test_whole_streets_stay_apart_from_numbered_ones(self):
        got, _ = read("вул. Паркова,Гожулівська-30,101, Героїв ОУН, Супрунівська,13")
        self.assertEqual(got, [("Паркова", "вулиця", []), ("Гожулівська", "вулиця", ["30", "101"]),
                               ("Героїв ОУН", "вулиця", []), ("Супрунівська", "вулиця", ["13"])])

    def test_the_shortest_street(self):
        got, unread = read("вул. Ювілейна, 41, 41а. Яр, Шилівська")
        self.assertEqual([(n, h) for n, _, h in got],
                         [("Ювілейна", ["41", "41а"]), ("Яр", []), ("Шилівська", [])])
        self.assertEqual(unread, [])

    def test_type_of_a_run(self):
        got, _ = read("вул. Довга, Кленова, Моторний, Вузька; пров. Залізний, Рожевий, П.Мирного-10")
        self.assertEqual([k for _, k, _ in got],
                         ["вулиця", "вулиця", None, None, "провулок", "провулок", None])

    def test_type_after_the_name(self):
        got, _ = read("вул. К.Шосе-10, 11; Х.Шосе, Подільський узвіз, Соборний майдан-3")
        self.assertEqual(got, [("Київське", "шосе", ["10", "11"]), ("Х.", "шосе", []),
                               ("Подільський", "узвіз", []), ("Соборний", "майдан", ["3"])])

    def test_ordinals(self):
        got, _ = read("1-й, 2-й Прорізний, вул. 3-й Проспект Лугова, 1-ша Черепична")
        self.assertEqual([n for n, _, _ in got], ["1-й Прорізний", "2-й Прорізний", "3-й Проспект",
                                                  "Лугова", "1-ша Черепична"])

    def test_numbers_inside_names(self):
        got, _ = read("вул. 23 Вересня, 11, 23, 323 км, 1Травня")
        self.assertEqual(got, [("23 Вересня", "вулиця", ["11", "23"]), ("323 км", "вулиця", []),
                               ("1 Травня", "вулиця", [])])

    def test_initial_after_a_number_is_not_a_house_letter(self):
        got, _ = read("вул. Новий Базар, 34а, 42", "Г.Чорнобильців, 8")
        self.assertEqual(got[0][2], ["34а", "42"])
        self.assertEqual(got[1][0], "Г. Чорнобильців")

    def test_list_goes_on_after_a_stop_only_with_two_numbers(self):
        got, _ = read("вул. Мала 2, 7; 3,1; вул. Довга 5")
        self.assertEqual(got[0][2], ["2", "7", "3", "1"])
        got, unread = read("пров. Мальцева, 10; 6.Хорольський, 9")
        self.assertEqual([h for _, _, h in got], [["10"], ["9"]])
        self.assertEqual(unread, [("numbers without a street", "6")])

    def test_doubtful_numbers_are_all_reported_and_the_street_is_not_whole(self):
        got, unread = read("вул. Михайличенка.114/25, 115; Підгірна ;12, 14")
        self.assertEqual(got, [])
        self.assertEqual([t for _, t in unread], ["Михайличенка: 114/25, 115", "Підгірна: 12, 14"])

    def test_a_dash_with_no_houses_is_not_a_whole_street(self):
        got, unread = read("вул. Квітки Цісик-; Далека")
        self.assertEqual([n for n, _, _ in got], ["Далека"])
        self.assertEqual(len(unread), 1)

    def test_unreadable_numbers(self):
        got, unread = read("вул. Довга 5, 59а60, 97|22, 103а-г, 28G, 34гп, 20 кв.1 кв.2, 7")
        self.assertEqual(got, [("Довга", "вулиця", ["5", "7"])])
        self.assertEqual(len(unread), 6)

    def test_firms_and_brackets(self):
        got, _ = read('вул. Зіньківська, 51/2 АТ "Полтавахолод", вул. Івана Сірка (Щербакова), '
                      'Соборності 28/13 (ПРАТ "ТД "ЦУМ"); Штурмового Загону "ОДІН",7')
        self.assertEqual([(n, h) for n, _, h in got], [
            ("Зіньківська", ["51/2"]), ("Івана Сірка", []), ("Соборності", ["28/13"]),
            ("Штурмового Загону Один", ["7"])])


class JoinTest(unittest.TestCase):
    def test_numbers_wrapped_over_lines(self):
        self.assertEqual(join_lines(["82/15,84", "/16,86,20", "а,22"]), "82/15,84/16,86,20а,22")

    def test_a_number_that_may_be_cut_in_two_is_marked(self):
        self.assertEqual(join_lines(["341,1", "43"]), "341,1|43")


if __name__ == "__main__":
    unittest.main()
