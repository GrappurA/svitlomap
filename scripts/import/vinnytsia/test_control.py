import unittest

from vinnytsia.city import street_plans
from vinnytsia.control import candidates, choose
from vinnytsia.street_match import OsmStreets
from voe.parse import Row

NAMES = ["Соборна вулиця", "вулиця Київська", "вулиця Зодчих", "вулиця Бучми", "вулиця Нова"]


def row(subqueue, street, houses):
    return Row("vinnytsia", subqueue, street, "вулиця", houses)


def outline(number, street, house):
    return {"id": number, "tags": {"addr:street": street, "addr:housenumber": house}}, [], (28.4, 49.2)


class ControlTest(unittest.TestCase):
    def setUp(self):
        self.plans, _ = street_plans([
            row("1.1", "Соборна", "1,3,5,10-20"), row("2.1", "Соборна", "3"),
            row("2.1", "Київська", "7"), row("3.1", "Зодчих", "2"), row("3.2", "Зодчих", None),
            row("4.2", "Бучми", "8"), row("4.2", "Бучми", None), row("4.2", "Нова", None),
        ], OsmStreets(NAMES))

    def found(self, outlines, sites=None):
        return candidates(outlines, self.plans, sites or {})

    def test_only_certain_houses(self):
        found = self.found([
            outline(1, "Соборна вулиця", "1"),
            outline(2, "Соборна вулиця", "3"),     # two підчерги
            outline(3, "Соборна вулиця", "14"),    # only inside a range
            outline(4, "Соборна вулиця", "1;5"),   # two houses
            outline(5, "вулиця Зодчих", "2"),      # street also whole under 3.2
            outline(7, "вулиця Бучми", "8"),       # street also whole, same підчерга: fine
            outline(8, "вулиця Нова", "4"),        # whole street, fills up the short 4.2
            outline(9, "вулиця Нова", "6"),        # one such house per street
            outline(6, "Соборна вулиця", "99"),    # not listed
        ])
        self.assertEqual(len(found), 3)
        self.assertLessEqual({"вулиця соборна/1", "вулиця бучми/8"}, set(found))
        self.assertEqual(sum(i.startswith("вулиця нова/") for i in found), 1)
        self.assertEqual(found["вулиця соборна/1"][1].subqueue, "1.1")

    def test_site_that_disagrees(self):
        house = [outline(1, "Соборна вулиця", "1")]
        self.assertEqual(self.found(house, {1: {"4.1"}}), {})
        self.assertEqual(len(self.found(house, {1: {"1.1"}})), 1)

    def test_choose_spreads_then_repeats_a_street(self):
        found = self.found([outline(1, "Соборна вулиця", "1"), outline(2, "Соборна вулиця", "5"),
                            outline(3, "вулиця Київська", "7")])
        chosen = choose(found, 2)
        self.assertEqual({c.subqueue for c in chosen}, {"1.1", "2.1"})
        self.assertEqual(chosen, choose(found, 2))
        self.assertEqual(len(choose(found, 3)), 3)
        with self.assertRaises(ValueError):
            choose(found, 4)


if __name__ == "__main__":
    unittest.main()
