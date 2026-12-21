import unittest

from hoe import cells


class NamesTest(unittest.TestCase):
    def test_wrapped_street_and_settlement(self):
        self.assertEqual(cells.street("вул. Святослава\nХороброго князя"),
                         "вул. Святослава Хороброго князя")
        self.assertEqual(cells.settlement("Вербка-\nМурована"), "Вербка-Мурована")
        self.assertEqual(cells.settlement("Велика\nКалинівка"), "Велика Калинівка")

    def test_street_type_is_kept_and_unglued(self):
        self.assertEqual(cells.street("проїздМиру"), "проїзд Миру")
        self.assertEqual(cells.street("проїзд1-й Персиковий"), "проїзд 1-й Персиковий")
        self.assertEqual(cells.street("проїздд 3-й\nКришталевий"), "проїзд 3-й Кришталевий")
        self.assertEqual(cells.street("пр.Миру"), "пр. Миру")
        self.assertEqual(cells.street("вул.\nСтарокостянтинівське\nшосе"),
                         "вул. Старокостянтинівське шосе")
        self.assertEqual(cells.street("Масівецьке шосе"), "Масівецьке шосе")


class HousesTest(unittest.TestCase):
    def test_forms_are_kept(self):
        self.assertEqual(cells.houses(" 16/1, 36А, 34/2А, 2а"), ["16/1", "36А", "34/2А", "2а"])

    def test_wrapped_list_and_wrapped_number(self):
        self.assertEqual(cells.houses("5/7,\n7/3В, 7/8-\n16, 7/8- 17, 5 /1, 1/1 А"),
                         ["5/7", "7/3В", "7/8-16", "7/8-17", "5/1", "1/1А"])

    def test_qualifier_joins_the_house_before(self):
        self.assertEqual(cells.houses("3, 3, корп.1, 3, корп.2"), ["3", "3 корп.1", "3 корп.2"])
        self.assertEqual(cells.houses("18/2,п.1, 93,під.1, 2А\nкорп.4, 2Д, к.1"),
                         ["18/2 п.1", "93 під.1", "2А корп.4", "2Д к.1"])

    def test_empty_parts_are_dropped(self):
        self.assertEqual(cells.houses("-, 1, , 10"), ["1", "10"])


class SubqueueTest(unittest.TestCase):
    def test_read(self):
        self.assertEqual(cells.subqueue("1.1. підчерга"), "1.1")

    def test_unknown_text_is_an_error(self):
        with self.assertRaises(ValueError):
            cells.subqueue("1 черга")


if __name__ == "__main__":
    unittest.main()
