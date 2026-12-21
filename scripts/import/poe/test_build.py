import unittest

from poe import conflicts
from poe.build import Builder
from poe.houses import out_of_line, read_range
from poe.names import Spellings
from poe.pdf_cells import Cell, boxes
from poe.sections import CITY, VILLAGES, Row, rows


def built(*items):
    builder = Builder()
    for page, (subqueue, branch, text) in enumerate(items, 1):
        builder.add_row(Row(page, "1", subqueue, branch, [text]))
    return builder, builder.finish()


class SectionsTest(unittest.TestCase):
    def test_only_poltava_branches_and_their_subqueue(self):
        cells = [Cell(1, "", ["Перша черга"]), Cell(1, "", ["Перша черга І підчерга"]),
                 Cell(1, "", ["Полтавська об'єднана філія АТ «ПОЛТАВАОБЛЕНЕРГО»"]),
                 Cell(1, "1", ["вул. А"]),
                 Cell(1, "", ["Горішньоплавнівська дільниця Кременчуцької об'єднаної філії"]),
                 Cell(1, "1", ["вул. Б"]), Cell(2, "", ["Перша черга ІІ підчерга"]),
                 Cell(2, "1", ["вул. В"]),
                 Cell(2, "", ["Полтавська дільниця РЕМ Полтавської об'єднаної філії"]),
                 Cell(2, "1", ["с. Г"], cut=True), Cell(3, "2", ["вул. Ґ"]), Cell(3, "3", ["с. Д"])]
        found, seen = rows(cells)
        self.assertEqual(seen, ["1.1", "1.2"])
        self.assertEqual([(r.subqueue, r.branch, r.lines) for r in found], [
            ("1.1", CITY, ["вул. А"]), ("1.2", VILLAGES, ["с. Г", "вул. Ґ"]),
            ("1.2", VILLAGES, ["с. Д"])])

    def test_row_open_at_the_page_end(self):
        def line(top):
            return {"x0": 6, "x1": 786, "top": top, "bottom": top + 1}
        side = {"x0": 5, "x1": 6, "top": 57, "bottom": 300}
        self.assertEqual(boxes([line(57), line(100), side], 792), [(57, 100, False), (100, 300, True)])


class SettlementsTest(unittest.TestCase):
    def test_village_right_after_a_house_list(self):
        builder, _ = built(("3.1", CITY, "с.Розсошенці: вул. Горбанівська, 6, 16.с.Горбанівка: Калинова, 1а"))
        self.assertEqual([(h["settlement"], h["house"]) for h in builder.houses.values()],
                         [("Розсошенці", "6"), ("Розсошенці", "16"), ("Горбанівка", "1А")])
        self.assertTrue(all(h["settlement_doubt"] for h in builder.houses.values()))

    def test_villages_named_without_the_mark(self):
        builder, _ = built(("1.2", VILLAGES, "с.Івашки вул. Лісна, пров. Вишневий , Шостаки, Супрунівка вул. Миру"))
        self.assertEqual([(w["settlement"], w["street"]) for w in builder.whole.values()],
                         [("Івашки", "Лісна"), ("Івашки", "Вишневий"), ("Супрунівка", "Миру")])
        self.assertEqual([s["settlement"] for s in builder.settlements.values()], ["Шостаки"])

    def test_village_inside_a_street_name_makes_the_rest_doubtful(self):
        builder, _ = built(("3.2", VILLAGES, "с. Розсошенці, вул. Соборна Горбанівка, Лісна, с. Мачухи вул. Шлях"))
        self.assertEqual([w["street"] for w in builder.whole.values()], ["Соборна", "Шлях"])
        self.assertEqual(builder.unread[0]["reason"], "settlement not certain")

    def test_a_firm_row_gives_nothing(self):
        builder, _ = built(("4.1", CITY, 'ТОВ "Епіцентр К"'), ("4.1", CITY, "ВО Знамя"))
        self.assertEqual((builder.whole, builder.houses), ({}, {}))


class HousesTest(unittest.TestCase):
    def test_ranges(self):
        self.assertEqual(read_range("11-44а"), ("11", "44А"))
        for text in ("29-14", "6а-1", "23/83-2", "9-1"):
            self.assertIsNone(read_range(text), text)

    def test_dash_that_stands_for_a_slash(self):
        builder, _ = built(("5.1", CITY, "м. Полтава: вул. Сковороди-11, 1-3"),
                           ("1.1", CITY, "м. Полтава: вул. Сковороди 1/3; Малорудчанська, 1-23"))
        self.assertEqual([(r["street"], r["sides"]) for r in builder.ranges.values()],
                         [("Малорудчанська", "unknown")])
        self.assertEqual(builder.unread[0]["reason"], "dash is not a range")

    def test_glued_numbers(self):
        self.assertEqual(out_of_line(["50", "51", "52", "5354", "56"]), ["5354"])
        self.assertEqual(out_of_line(["98", "99", "100", "101", "102"]), [])


class ConflictsTest(unittest.TestCase):
    def test_spellings(self):
        names = Spellings(["О. Пчілки", "Олени Пчілки", "Пчілки О.", "Шевченка"])
        self.assertEqual(len({names.key(n) for n in ("О. Пчілки", "Олени Пчілки", "Пчілки О.")}), 1)

    def test_conflicts_are_recorded_and_the_list_keeps_both(self):
        builder, spellings = built(("1.1", CITY, "м. Полтава: вул. Довга, Садова 5"),
                                   ("5.1", CITY, "м. Полтава: вул. Довга, Садова 5, 7"),
                                   ("3.1", CITY, "м. Полтава: вул. Довга 9"))
        whole, houses = list(builder.whole.values()), list(builder.houses.values())
        self.assertEqual(len(whole), 2)
        self.assertEqual(conflicts.whole_streets(whole, spellings)[0]["subqueues"], ["1.1", "5.1"])
        self.assertEqual(conflicts.whole_against_houses(whole, houses, spellings)[0]["houses_under"], ["3.1"])
        self.assertEqual([(c["house"], c["subqueues"]) for c in conflicts.houses(houses, spellings)],
                         [("5", ["1.1", "5.1"])])

    def test_lane_and_street_of_one_name_do_not_conflict(self):
        builder, spellings = built(("1.1", CITY, "м. Полтава: вул. Шевченка"),
                                   ("5.1", CITY, "м. Полтава: пров. Шевченка"))
        self.assertEqual(conflicts.whole_streets(list(builder.whole.values()), spellings), [])


if __name__ == "__main__":
    unittest.main()
