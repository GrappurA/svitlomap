import unittest

from cvoe.page import read_page, subqueue

HEAD = '<div class="h_line"><s>Населений пункт</s><p>Вулиця</p><b>Будинок</b><u>Група</u></div>'


def row(place, street, house, group):
    return f"<div><s>{place}</s><p>{street}</p><b>{house}</b><u>{group}</u></div>"


class PageTest(unittest.TestCase):
    def test_groups_keep_their_order(self):
        self.assertEqual([subqueue(str(n)) for n in range(1, 13)],
                         ["1.1", "1.2", "2.1", "2.2", "3.1", "3.2", "4.1", "4.2", "5.1", "5.2", "6.1", "6.2"])
        for bad in ("0", "13", "1.1", ""):
            with self.assertRaises(ValueError):
                subqueue(bad)

    def test_row(self):
        page = HEAD + row("м. Чернівці", "вул. РУСЬКА", "буд.  26/1", "8") + row(
            "с. ЧАГОР", "вул. Кам&#039;яна", "буд. 5 Б", "12")
        self.assertEqual(read_page(page), [
            {"settlement": "Чернівці", "street": "вул. РУСЬКА", "house": "26/1", "subqueue": "4.2"},
            {"settlement": "Чагор", "street": "вул. Кам'яна", "house": "5 Б", "subqueue": "6.2"}])

    def test_a_row_of_another_shape_stops_the_import(self):
        with self.assertRaises(ValueError):
            read_page(HEAD + row("м. Чернівці", "вул. РУСЬКА", "буд. 1", "8") + "<div><u>5</u></div>")
        with self.assertRaises(ValueError):
            read_page("<html></html>")


if __name__ == "__main__":
    unittest.main()
