import unittest

from oeif.cells import join_lines, table_rows
from oeif.parse import ParseError, fix_letters, rows_of

BORDERS = [18, 52, 95, 178, 247, 357, 822]
LINES = [54, 62, 80]


def word(text, x, top, width=3.0):
    """Characters of one string written in one go, as the PDF does."""
    return [{"text": c, "x0": x + i * width, "x1": x + (i + 1) * width, "top": top,
             "bottom": top + 6} for i, c in enumerate(text)]


class Cells(unittest.TestCase):
    def test_overprinted_settlement_stays_in_its_column(self):
        chars = (word("1", 34, 55) + word("1", 72, 55) + word("Район", 96.1, 55)
                 + word("Березівка (Івано-Франківська ОТГ)", 179.1, 55)
                 + word("П.Сагайдачного", 249.0, 55) + word("2, 4", 358.7, 55))
        self.assertEqual(table_rows(chars, LINES, BORDERS),
                         [["1", "1", "Район", "Березівка (Івано-Франківська ОТГ)",
                           "П.Сагайдачного", "2, 4"]])

    def test_wrapped_house_list_belongs_to_its_row(self):
        chars = (word("1, 44-", 358.7, 63) + word("Вулиця", 249.0, 68) + word("Б, 52", 358.7, 72))
        [row] = table_rows(chars, LINES, BORDERS)
        self.assertEqual((row[4], row[5]), ("Вулиця", "1, 44-Б, 52"))

    def test_join_lines(self):
        self.assertEqual(join_lines(["23/", "2, 5,", "6"]), "23/2, 5, 6")


class Rows(unittest.TestCase):
    def test_header_skipped_and_latin_letters_fixed(self):
        rows = rows_of([["Черга", "Підчерга", "Район", "Населений пункт", "Вулиця", "Будинки"],
                        ["1", "2", "р", "Село", "Бaндери", "87A"]], "1.2")
        self.assertEqual([(r.subqueue, r.street, r.houses) for r in rows],
                         [("1.2", "Бандери", "87A")])

    def test_wrong_subqueue_stops(self):
        with self.assertRaises(ParseError):
            rows_of([["2", "1", "р", "Село", "Вул", "1"]], "1.2")

    def test_latin_only_word_is_left(self):
        self.assertEqual(fix_letters("САД-4 XIV"), "САД-4 XIV")


if __name__ == "__main__":
    unittest.main()
