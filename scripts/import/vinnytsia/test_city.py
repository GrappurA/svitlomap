import unittest

from vinnytsia.city import building_subqueues, street_plans
from vinnytsia.sites import match_sites
from vinnytsia.street_match import OsmStreets
from voe.parse import Row

OSM = OsmStreets(["вулиця Петра Запорожця", "Соборна вулиця", "Хмельницьке шосе",
                  "вулиця Марка Кропивницького", "2-й проїзд Журналістів", "вулиця Шолом-Алейхема",
                  "проспект Юності", "провулок Юності"])


def row(subqueue, street, houses=None, kind=None, site=None):
    return Row("vinnytsia", subqueue, street, kind, houses, site)


class StreetMatchTest(unittest.TestCase):
    def test_short_forms_and_initials(self):
        self.assertEqual(OSM.find("П. Запорожця", "вулиця"), ("вулиця", ("запорожця", "петра")))
        self.assertEqual(OSM.find("Хм.", "шосе"), ("шосе", ("хмельницьке",)))
        self.assertEqual(OSM.find("Кропивницького", None),
                         ("вулиця", ("кропивницького", "марка")))

    def test_no_type_or_ordinal_mixups(self):
        self.assertIsNone(OSM.find("Журналістів", None))
        self.assertIsNone(OSM.find("Соборна", "провулок"))
        self.assertIsNone(OSM.find("Юності", "пр"))  # проспект or провулок: not sure

    def test_alias(self):
        self.assertEqual(OSM.find("Ш Алейхема", "вулиця", "вулиця Шолом-Алейхема"),
                         ("вулиця", ("шолом-алейхема",)))
        self.assertIsNone(OSM.find("Ш Алейхема", "вулиця", "вулиця Немає"))


class CityTest(unittest.TestCase):
    def setUp(self):
        rows = [row("1.1", "Соборна", "1,6-17", "вулиця"), row("2.1", "Соборна", "15,40"),
                row("3.1", "Соборна", None, "вулиця"),
                row("4.1", "Хм.", None, "шосе"), row("5.2", "Хм.", None, "шосе"),
                row("6.1", "Немає Такої", "1-5", "вулиця")]
        self.plans, self.missing = street_plans(rows, OSM)

    def test_house_in_one_list(self):
        self.assertEqual(building_subqueues(("Соборна вулиця", "16"), self.plans)[0], ["1.1"])

    def test_house_in_two_lists_is_several(self):
        self.assertEqual(building_subqueues(("Соборна вулиця", "15"), self.plans)[0],
                         ["1.1", "2.1"])

    def test_whole_street_mention_ignored_beside_numbered_lists(self):
        self.assertEqual(building_subqueues(("Соборна вулиця", "99"), self.plans)[0], [])

    def test_whole_street_counts_where_no_numbers(self):
        self.assertEqual(building_subqueues(("Хмельницьке шосе", "3"), self.plans)[0],
                         ["4.1", "5.2"])

    def test_osm_house_list(self):
        self.assertEqual(building_subqueues(("Соборна вулиця", "40;41"), self.plans)[0], ["2.1"])

    def test_missing_street_reported(self):
        self.assertEqual(self.missing, [("Немає Такої", "вулиця")])

    def test_sites_by_exact_name_only(self):
        rows = [row("1.1", None, site='ЖК "Набережний квартал 2"'), row("2.2", None, site="ЗОШ№17"),
                row("3.1", None, site="Педуніверситет")]
        found, missed = match_sites(rows, [(1, "Набережний квартал 2"), (2, "Набережний квартал 2"),
                                           (3, "ЗОШ № 17"), (4, "Педагогічний університет")])
        self.assertEqual(found, {1: {"1.1"}, 2: {"1.1"}, 3: {"2.2"}})
        self.assertEqual([r.site for r in missed], ["Педуніверситет"])


if __name__ == "__main__":
    unittest.main()
