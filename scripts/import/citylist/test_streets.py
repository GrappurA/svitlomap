import unittest

from addresses.streets import key_of
from citylist.former import former_names
from citylist.streets import match_streets


def run(names, osm, **extra):
    found, _ = match_streets(names, [key_of(n) for n in osm], **extra)
    return {osm_name: sorted(found[key_of(osm_name)][1]) for osm_name in osm
            if key_of(osm_name) in found}


class Streets(unittest.TestCase):
    def test_spellings_of_one_street_share_the_list(self):
        got = run(["В.Стуса"], ["вулиця Стуса", "вулиця Василя Стуса"])
        self.assertEqual(got, {"вулиця Стуса": ["В.Стуса"], "вулиця Василя Стуса": ["В.Стуса"]})

    def test_two_listed_streets_with_nested_names_stay_apart(self):
        osm = ["вулиця Верхня", "вулиця Верхня Берегова"]
        self.assertEqual(run(["вулиця Верхня", "вулиця Верхня Берегова"], osm),
                         {osm[0]: ["вулиця Верхня"], osm[1]: ["вулиця Верхня Берегова"]})

    def test_a_number_in_the_longer_name_keeps_it_apart(self):
        full = "вулиця Богдана Хмельницького"
        got = run(["вулиця Богдана Хмельницького", "вулиця Полтавська"],
                  [full, "вулиця Богдана Хмельницького 21 Полтава Полтавська область"])
        self.assertEqual(got[full], ["вулиця Богдана Хмельницького"])

    def test_a_name_fitting_two_streets_colours_nothing(self):
        osm = ["вулиця Юрія Коцюбинського", "вулиця Михайла Коцюбинського"]
        self.assertEqual(run(["Коцюбинського"], osm), {})

    def test_two_people_on_one_bare_name_colour_nothing(self):
        self.assertEqual(run(["І.Франка", "П.Франка"], ["вулиця Франка"]), {})

    def test_plain_street_wins_over_lane(self):
        got = run(["Незалежності"], ["вулиця Незалежності", "провулок Незалежності"])
        self.assertEqual(list(got), ["вулиця Незалежності"])

    def test_former_name_until_another_street_has_it(self):
        old = {key_of("вулиця Мирослава Симчича"): ["Токарська вулиця"]}
        self.assertEqual(run(["Токарська"], ["вулиця Мирослава Симчича"], former=old),
                         {"вулиця Мирослава Симчича": ["Токарська"]})
        got = run(["Токарська"], ["вулиця Мирослава Симчича", "Токарська вулиця"], former=old)
        self.assertEqual(list(got), ["Токарська вулиця"])

    def test_current_and_former_names_are_both_the_street(self):
        old = {key_of("вулиця Владики Софрона Мудрого"): ["Гарбарська вулиця"]}
        got = run(["Гарбарська", "Софрона Мудрого"], ["вулиця Владики Софрона Мудрого"], former=old)
        self.assertEqual(got["вулиця Владики Софрона Мудрого"], ["Гарбарська", "Софрона Мудрого"])

    def test_alias_by_hand(self):
        got = run(["М.Коперника"], ["вулиця Коперніка"],
                  aliases={"вулиця Коперніка": ["М.Коперника"]})
        self.assertEqual(got, {"вулиця Коперніка": ["М.Коперника"]})

    def test_former_names_from_roads(self):
        square = [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]]
        road = {"tags": {"name": "вулиця Нова", "old_name": "вулиця Стара;Old street"},
                "geometry": [{"lon": 0.5, "lat": 0.5}]}
        self.assertEqual(former_names([road], {"С": square}),
                         {"С": {key_of("вулиця Нова"): {"вулиця Стара"}}})
        taken = {"tags": {"name": "вулиця Стара"}, "geometry": road["geometry"]}
        self.assertEqual(former_names([road, taken], {"С": square}),
                         {"С": {key_of("вулиця Нова"): set()}})


if __name__ == "__main__":
    unittest.main()
