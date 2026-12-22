import unittest

from addresses.streets import key_of
from citylist.plans import street_plans
from khmelnytskyi.aliases import ALIASES
from khmelnytskyi.config import MAIN as CITY, SETTLEMENTS
from khmelnytskyi.names import street_name
from khmelnytskyi.rows import Row


class AliasesTest(unittest.TestCase):
    def test_settlements_are_the_import_s(self):
        self.assertLessEqual({place for place, _ in ALIASES}, set(SETTLEMENTS))

    def test_listed_names_are_written_as_names_py_writes_them(self):
        for listed in ALIASES.values():
            self.assertEqual([street_name(n) for n in listed], listed)

    def test_no_two_entries_for_one_street(self):
        keys = [(place, key_of(osm)) for place, osm in ALIASES]
        self.assertEqual(len(keys), len(set(keys)))


class StreetsTheTwoSourcesNameDifferently(unittest.TestCase):
    """Matched with the city's aliases; each OSM street takes the list's houses."""

    def match(self, osm, listed):
        rows = [Row(CITY, name, houses, q) for name, houses, q in listed]
        aliases = {o: names for (place, o), names in ALIASES.items() if place == CITY}
        matched, unmatched = street_plans(rows, {key_of(n) for n in osm}, aliases=aliases)
        return {n: matched.get(key_of(n)) for n in osm}, unmatched

    def test_renamed_street_beside_buildings_with_the_old_name(self):
        new, old = "вулиця Героя України Костянтина Михальчука", "вулиця Короленка"
        found, _ = self.match([new, old], [(old, "5, 165", "2.2")])
        self.assertEqual(found[new].subqueues(["5"]), ["2.2"])
        self.assertEqual(found[old].subqueues(["165"]), ["2.2"])

    def test_lane_takes_the_street_s_list_and_keeps_its_own(self):
        osm = "провулок Кудрянки"
        found, unmatched = self.match([osm], [(osm, "3, 18", "2.1"),
                                              ("вулиця Кудрянки", "3", "2.1"),
                                              ("вулиця Кудрянки", "31", "2.2")])
        self.assertEqual([found[osm].subqueues([n]) for n in ("3", "18", "31")],
                         [["2.1"], ["2.1"], ["2.2"]])
        self.assertEqual(unmatched, {})

    def test_full_names(self):
        for osm, listed in (("вулиця Білаша", "вулиця Білаша Олександра"),
                            ("провулок Параджанова", "провулок Параджанова Сергія")):
            found, _ = self.match([osm], [(listed, "7", "6.2")])
            self.assertEqual(found[osm].subqueues(["7"]), ["6.2"], osm)


if __name__ == "__main__":
    unittest.main()
