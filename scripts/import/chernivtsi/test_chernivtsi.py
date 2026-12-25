import sqlite3
import unittest

from addresses.streets import key_of
from chernivtsi.aliases import ALIASES
from chernivtsi.names import shown_entry, street_name
from chernivtsi.outlines import DISAGREE, settle, with_register
from chernivtsi.parts import split_seed
from chernivtsi.register import join, read_new, read_old
from citylist.plans import street_plans
from khmelnytskyi.rows import Row


class NamesTest(unittest.TestCase):
    def same(self, expected, *written):
        for name in written:
            self.assertEqual(street_name(name), expected, name)

    def test_lanes_of_the_three_sources(self):
        self.same("1-й провулок Шипинський", "вул. ШИПИНСЬКИЙ ПРОВ.1", "1 провул.Шипинський",
                  "Шипинський пров.1", "вул. ШИПИНСЬКИЙ ПРОВ. 1-Й", "1-й провулок Шипинський")
        self.same("4-й провулок Таджицький", "вул. 4-й ПРОВ.ТАДЖИЦЬКИЙ ПРОВ.")
        self.same("2-й провулок Карбулицького І.", "вул. КАРБУЛИЦЬКОГО І.ПРОВ2")
        self.same("провулок Нагірний", "вул. НАГІРНИЙ ПРОВ.", "провул.Нагірний", "вул. НАГІРНИЙ ПРОВ")

    def test_streets(self):
        self.same("вулиця Руська", "вул. РУСЬКА", "вул.Руська", "Руська", "вулиця Руська")
        self.same("вулиця О. Гончара", "вул. О.ГОНЧАРА")
        self.same("вулиця 28 Червня", "28 Червня", "вул. 28 ЧЕРВНЯ")
        self.same("вулиця Приміська 5", "вул. ПРИМІСЬКА5")
        self.same("проспект Незалежності", "вул. ПР НЕЗАЛЕЖНОСТІ", "проспект НЕЗАЛЕЖНОСТІ")
        self.same("вулиця Чернівецька", "вул. Чернiвецька")  # a Latin i
        self.same("вулиця Проектна", "вул. ПРОЕКТНА")        # not a «пр.»
        self.same("вулиця Площанська", "вул. ПЛОЩАНСЬКА")

    def test_former_name_is_left_out(self):
        self.same("вулиця Івановича Юрія", "вул. ІВАНОВИЧА ЮРІЯ(ТОМСЬКА)")
        self.same("1-й провулок Боштана Ярослава", "вул. БОШТАНА ЯРОСЛАВА ПРОВ.1(КУРЧАТОВА)")
        self.same("вулиця Урсуляк Віоріки", "вул. УРСУЛЯК ВІОРІКИ(ПЕТРАШЕВСЬКОГО0")

    def test_a_zavulok_is_not_the_street_of_its_name(self):
        lane = street_name("завул.Боштана Ярослава")
        rows = [Row("Чернівці", street_name("вул. БОШТАНА ЯРОСЛАВА"), "1, 2", "1.1")]
        matched, _ = street_plans(rows, {key_of(lane): 1, key_of("вулиця Ярослава Боштана"): 1})
        self.assertNotIn(key_of(lane), matched)
        entry = {"id": 1, "type": "тупик", "name": "Боштана Ярослава тупик 2-й", "search": "2-й боштана ярослава"}
        self.assertEqual(shown_entry(entry), {"id": 1, "type": "завулок", "name": "Боштана Ярослава 2-й",
                                              "search": "2-й боштана завулок ярослава"})
        plain = {**entry, "type": "вулиця", "name": "Боштана"}
        self.assertEqual(shown_entry(plain), plain)

    def test_aliases_are_written_as_the_import_writes_names(self):
        for (_, name), listed in ALIASES.items():
            self.assertEqual([street_name(n) for n in [name, *listed]], [name, *listed])


class RegisterTest(unittest.TestCase):
    def test_number_and_street_today(self):
        old = [(25.0 + i / 1000, 48.0, "вулиця Стара", str(i)) for i in range(1, 11)]
        new = [(x, y, "вулиця Нова") for x, y, _, _ in old[:9]] + [(25.010, 48.0, "вулиця Інша")]
        points, former = join(old, new)
        self.assertEqual({p[2] for p in points}, {"вулиця Нова"})
        self.assertEqual(len(points), 9)  # house 10 moved to another street: its number may differ
        self.assertEqual(former, {"вулиця Нова": {"вулиця Стара"}})

    def test_far_or_gone_points_do_not_count(self):
        old = [(25.0, 48.0, "А", "1"), (25.1, 48.0, "А", "2")]
        self.assertEqual(join(old, [(25.00001, 48.0, "А")]), ([], {}))  # 0.74 m away

    def test_a_street_split_in_halves_names_nothing(self):
        old = [(25.0 + i / 1000, 48.0, "А", str(i)) for i in range(4)]
        new = [(x, y, "Б" if i < 2 else "В") for i, (x, y, _, _) in enumerate(old)]
        self.assertEqual(join(old, new), ([], {}))

    def test_files(self):
        self.assertEqual(read_old([
            {"latlng": "25.9 48.2", "addressthoroughfare": "Руська", "addresslocatordesignator": " 1а "},
            {"latlng": "", "addressthoroughfare": "Руська", "addresslocatordesignator": "2"}]),
            [(25.9, 48.2, "Руська", "1а")])

        def feature(coordinates, city="м.Чернівці"):
            return {"geometry": {"coordinates": coordinates},
                    "properties": {"city_name": city, "str_doc_name": "вул.Руська"}}
        self.assertEqual(read_new([feature([[25.9, 48.2]]), feature([25.8, 48.1]), feature([1, 2], "с.Коровія"),
                                   {"geometry": None, "properties": {"city_name": "м.Чернівці",
                                                                     "str_doc_name": "вул.А"}}], "м.Чернівці"),
                         [(25.9, 48.2, "вул.Руська"), (25.8, 48.1, "вул.Руська")])


class PartsTest(unittest.TestCase):
    def test_both_parts_hold_every_house_once(self):
        db = sqlite3.connect(":memory:")
        db.execute("CREATE TABLE streets (id, name, type, search, city)")
        db.execute("CREATE TABLE houses (street_id, house, house_key, subqueue, lat, lon, city)")
        db.execute("INSERT INTO houses VALUES (9, '1', '1', '1.1', 1, 1, 'lviv')")
        rows = [(1, "1", "1", "1.1", 48.2, 25.9), (1, "2", "2", "1.2", None, None)]
        streets = [{"id": 1, "name": "А", "type": "вулиця", "search": "а"}]
        for sql in split_seed("chernivtsi", "-- x\n", streets, rows):
            db.executescript(sql)
        found = db.execute("SELECT street_id, house, house_key, subqueue, lat, lon FROM houses "
                           "WHERE city = 'chernivtsi' ORDER BY house").fetchall()
        self.assertEqual(found, rows)
        self.assertEqual(db.execute("SELECT COUNT(*) FROM houses").fetchone(), (3,))


class SettleTest(unittest.TestCase):
    def setUp(self):
        rows = [Row("М", "вулиця Нова", "1", "1.1"), Row("М", "вулиця Нова", "2", "1.2"),
                Row("М", "вулиця Нова", "3", "1.1")]
        plans, _ = street_plans(rows, {key_of("вулиця Нова"): 1})
        self.plans = {"М": plans}

    def settled(self, osm, register):
        pair = (({"id": 1}, [], "М", osm), register)
        return settle([pair], self.plans)[0][0][3]

    def test_which_address_counts(self):
        one, two, three = [("вулиця Нова", n) for n in "123"]
        nowhere = ("вулиця Нема", "1")
        self.assertEqual(self.settled([one], []), [one])
        self.assertEqual(self.settled([nowhere], [two]), [two])
        self.assertEqual(self.settled([one], [nowhere]), [one])
        self.assertEqual(self.settled([one], [three]), [one, three])  # the same subqueue
        self.assertEqual(self.settled([one], [two]), [DISAGREE])
        self.assertEqual(self.settled([], [nowhere]), [nowhere])

    def test_points_only_inside_outlines_of_the_city(self):
        ring = [[0, 0], [0.001, 0], [0.001, 0.001], [0, 0.001], [0, 0]]
        far = [[x + 1, y] for x, y in ring]
        items = [({"id": 1}, ring, "М", []), ({"id": 2}, far, "Село", [])]
        points = [(0.0005, 0.0005, "А", "1"), (0.00101, 0.0005, "А", "2"), (1.0005, 0.0005, "А", "3")]
        self.assertEqual([found for _, found in with_register(items, points, "М")], [[("А", "1")], []])


if __name__ == "__main__":
    unittest.main()
