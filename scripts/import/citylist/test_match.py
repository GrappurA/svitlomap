import unittest

from addresses.streets import key_of
from citylist.match import points


class Points(unittest.TestCase):
    def test_initials_stand_for_first_names(self):
        self.assertEqual(points("С.Бандери", key_of("вулиця Степана Бандери")), 2)

    def test_initials_never_take_another_person(self):
        self.assertEqual(points("М.Коцюбинського", key_of("вулиця Юрія Коцюбинського")), 0)

    def test_trailing_number_must_be_on_the_street(self):
        self.assertEqual(points("Галицька 1", key_of("Галицька вулиця")), 0)

    def test_side_street_needs_the_word(self):
        self.assertEqual(points("Василя Стуса", key_of("бічна вулиця Василя Стуса")), 0)

    def test_im_and_nickname_are_left_out(self):
        self.assertTrue(points("Набережна ім. В.Стефаника", key_of("Набережна вулиця Василя Стефаника")))
        self.assertTrue(points('Д.Коцюбайла "Да Вінчі"', key_of("вулиця Дмитра Коцюбайла")))


if __name__ == "__main__":
    unittest.main()
