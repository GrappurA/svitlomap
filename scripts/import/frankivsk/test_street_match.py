import unittest

from addresses.streets import key_of
from frankivsk.street_match import city_name, match_streets, old_names


def match(osm, pdf, renamed=None, live=()):
    return match_streets(set(osm), pdf, renamed or {}, live)


class StreetMatchTest(unittest.TestCase):
    def test_district_mark_goes_and_village_marks_stay(self):
        self.assertEqual(city_name("Ботанічна ОПР"), "Ботанічна")
        self.assertEqual(city_name("Виноградна КР"), "Виноградна КР")

    def test_added_words_on_either_side(self):
        found = match(["вулиця Ярослава Пстрака", "вулиця Єфремова"],
                      ["Пстрака", "Єфремова Сергія"])
        self.assertEqual(found["вулиця Ярослава Пстрака"], [key_of("Пстрака")])
        self.assertEqual(found["вулиця Єфремова"], [key_of("Єфремова Сергія")])

    def test_added_words_need_one_candidate(self):
        found = match(["вулиця Івана Мельника", "вулиця Петра Мельника"], ["Мельника"])
        self.assertEqual(list(found.values()), [[], []])

    def test_village_street_is_not_the_city_street(self):
        self.assertEqual(match(["Виноградна вулиця"], ["Виноградна КР"]), {"Виноградна вулиця": []})

    def test_alias(self):
        self.assertEqual(match(["вулиця Коперніка"], ["М.Коперника"])["вулиця Коперніка"],
                         [key_of("М.Коперника")])

    def test_renamed_street_uses_old_name(self):
        found = match(["вулиця Дмитра Павличка"], ["Реміснича"],
                      {"вулиця Дмитра Павличка": {"Реміснича вулиця"}})
        self.assertEqual(found["вулиця Дмитра Павличка"], [key_of("Реміснича")])

    def test_street_listed_under_both_names(self):
        found = match(["вулиця Софрона Мудрого"], ["Софрона Мудрого", "Гарбарська"],
                      {"вулиця Софрона Мудрого": {"Гарбарська вулиця"}})
        self.assertEqual(found["вулиця Софрона Мудрого"],
                         [key_of("Софрона Мудрого"), key_of("Гарбарська")])

    def test_old_name_still_in_use_or_shared_is_ignored(self):
        old = {"Театральний провулок": {"вулиця Сірика"}}
        self.assertEqual(match(["Театральний провулок"], ["Сірика"], old, ["вулиця Сірика"]),
                         {"Театральний провулок": []})
        shared = {"вулиця Перша": {"вулиця Стара"}, "вулиця Друга": {"вулиця Стара"}}
        self.assertEqual(match(shared, ["Стара"], shared), {"вулиця Перша": [], "вулиця Друга": []})

    def test_old_names_from_roads(self):
        roads = [{"tags": {"name": "А", "old_name": "Б;B Street", "old_name:uk": "Б"}},
                 {"tags": {}}]
        self.assertEqual(old_names(roads), {"А": {"Б", "B Street"}})


if __name__ == "__main__":
    unittest.main()
