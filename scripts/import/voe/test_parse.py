import unittest

from voe.cells import assign
from voe.parse import parse
from voe.sections import blocks

# Page 1 of VOE's text as printed (shortened lines): «1.1» stands after its cell's first
# line, «1.2» after the middle line of the next cell.
PAGE_1 = """1
Графік погодинного відключення електроенергії
Назва населених пунктів, вулиць
СО "ВМЕМ"
1 1 черга
вул.Батозька 2-14 вул П.Запорожця 1-4, 9-28, 34
1.1 Площа перемоги 7, О.Довженка 7-14, Стеценка 2-18,35,48,48а.
вул. Симона Петлюри 3-34, вул.Мури 2-
4, 5-18 ЗОШ№17 вул.Інтернаціональна 3,4,13 М.Оводова 54,77
вул. Д.Галицького вул М.Амосова 14-76; вул О.Бурбело 12-26; вул
1.1
Шевченка 7,8-23; вул Миколайчука 18,24-30.
с.Агрономічне: вул. Мічуріна, вул Андріївська, масив "Садове",
вул. Затишна 7, провулок Гетьманський 23 вул. Карбишева 55
1.2
Восьма,Девята, Десята, Південна
1.2 вул.Ак. Ющенка 6,8,10,10а,12 вул. Бортняка 2,3,4,6
1.2 вул.Хм.Шосе, пр.Юності
"""


def rows_of(text):
    return parse(blocks(text))


def streets(rows, subqueue=None):
    return [(r.subqueue, r.street, r.houses) for r in rows
            if r.street and (subqueue is None or r.subqueue == subqueue)]


class CellTest(unittest.TestCase):
    def test_label_after_its_line_and_before_the_next_cell(self):
        found = assign(blocks(PAGE_1)[0].items)
        by_line = {text.split()[0]: q for _, q, text in found}
        self.assertEqual(by_line["Шевченка"], "1.1")
        self.assertEqual(by_line["с.Агрономічне:"], "1.2")
        self.assertEqual(by_line["вул.Батозька"], "1.1")

    def test_heading_and_page_number_end_blocks(self):
        text = PAGE_1 + "\n2\nНазва населених пунктів, вулиць\n2 2 черга\n2.1 вул.Келецька 3-37\n"
        found = [b.queue for b in blocks(text)]
        self.assertEqual(found, ["1", "2"])


class ParseTest(unittest.TestCase):
    def setUp(self):
        self.rows = rows_of(PAGE_1)

    def test_streets_and_ranges(self):
        got = streets(self.rows, "1.1")
        self.assertIn(("1.1", "Батозька", "2-14"), got)
        self.assertIn(("1.1", "П. Запорожця", "1-4,9-28,34"), got)
        self.assertIn(("1.1", "Стеценка", "2-18,35,48,48а"), got)
        self.assertIn(("1.1", "перемоги", "7"), got)

    def test_range_broken_over_lines(self):
        self.assertIn(("1.1", "Мури", "2-4,5-18"), streets(self.rows, "1.1"))

    def test_whole_street_has_no_houses(self):
        self.assertIn(("1.1", "Д. Галицького", None), streets(self.rows, "1.1"))
        self.assertIn(("1.2", "Хм.", None), streets(self.rows, "1.2"))

    def test_named_site_is_cut_out(self):
        sites = [r.site for r in self.rows if r.site]
        self.assertIn("ЗОШ№17", sites)
        self.assertIn(("1.1", "Інтернаціональна", "3,4,13"), streets(self.rows, "1.1"))

    def test_village_text_is_skipped(self):
        names = [r.street for r in self.rows if r.street]
        self.assertNotIn("Мічуріна", names)
        self.assertNotIn("Затишна", names)
        self.assertIn("Ак. Ющенка", names)

    def test_stryzhavka_list_over_lines_and_two_subqueues(self):
        text = ('СО "ВЦЕМ"\n1 1 черга\n'
                '1.1 смт.Стрижавка(2-й пров.Київський,Молодіжна,Будівельників), дитячий\n'
                '4 4 черга\n'
                'смт.Стрижавка(Стадіонна,Зарічна,пров.КармелюкаМічуріна,40-річчя\n'
                '4.1 Перемоги,Молодіжна)\n'
                '4.2 м. Вінниця вул. (Миколаївська, Тимофіївська.)\n')
        rows = rows_of(text)
        town = [(r.subqueue, r.street, r.kind) for r in rows if r.area == "stryzhavka"]
        self.assertIn(("1.1", "2-й Київський", "провулок"), town)
        self.assertIn(("1.1", "Молодіжна", None), town)
        self.assertIn(("4.1", "Молодіжна", None), town)
        self.assertIn(("4.1", "Кармелюка", "провулок"), town)
        self.assertIn(("4.1", "Мічуріна", None), town)
        self.assertIn(("4.1", "40-річчя Перемоги", None), town)
        city = [(r.subqueue, r.street) for r in rows if r.area == "vinnytsia"]
        self.assertIn(("4.2", "Миколаївська"), city)


if __name__ == "__main__":
    unittest.main()
