import unittest

from addresses.streets import StreetMatcher, key_of

LOE = [
    "Шевченка Т.", "Шевченка Т. (проспект)", "Мазепи І. гетьм.", "Липи Ю.", "Садова",
    "Шухевича В.", "Єфремова С. акад.", "Білогорська четверта", "Кордуби", "Дорошенка П.",
    "Чорновола В.", "Петрушевича Є.", "Червоної Калини", "Соснова", "Свободи. просп.",
]


def match(*osm_names):
    return StreetMatcher(LOE).match_all(osm_names)


class StreetMatcherTest(unittest.TestCase):
    def test_street_and_avenue_stay_apart(self):
        found = match("вулиця Тараса Шевченка", "проспект Тараса Шевченка")
        self.assertEqual(found["вулиця Тараса Шевченка"], key_of("Шевченка Т."))
        self.assertEqual(found["проспект Тараса Шевченка"], key_of("Шевченка Т. (проспект)"))

    def test_typed_name_needs_same_type(self):
        self.assertEqual(match("проспект Свободи")["проспект Свободи"], key_of("Свободи. просп."))
        self.assertIsNone(match("вулиця Свободи")["вулиця Свободи"])

    def test_titles_and_short_forms(self):
        self.assertEqual(match("вулиця Гетьмана Івана Мазепи")["вулиця Гетьмана Івана Мазепи"],
                         key_of("Мазепи І. гетьм."))
        self.assertEqual(match("вулиця Сергія Єфремова")["вулиця Сергія Єфремова"],
                         key_of("Єфремова С. акад."))

    def test_extra_words_must_match_initials(self):
        found = match("вулиця Старої Липи", "вулиця Романа Шухевича", "Бічна Садова вулиця",
                      "вулиця Соснова Поляна")
        self.assertEqual(set(found.values()), {None})
        self.assertEqual(match("вулиця Юрія Липи")["вулиця Юрія Липи"], key_of("Липи Ю."))

    def test_ordinals(self):
        self.assertEqual(match("4-та Білогорська вулиця")["4-та Білогорська вулиця"],
                         key_of("Білогорська четверта"))

    def test_first_names_learned_from_initials(self):
        # "Петра" stood for "П." in the first pass, so it may fill in for a name without one.
        found = match("вулиця Гетьмана Петра Дорошенка", "вулиця Петра Кордуби")
        self.assertEqual(found["вулиця Петра Кордуби"], key_of("Кордуби"))
        self.assertIsNone(match("вулиця Мирона Кордуби")["вулиця Мирона Кордуби"])

    def test_untyped_loe_name_for_square_or_avenue(self):
        found = match("проспект Вʼячеслава Чорновола", "площа Євгена Петрушевича")
        self.assertEqual(found["проспект Вʼячеслава Чорновола"], key_of("Чорновола В."))
        self.assertEqual(found["площа Євгена Петрушевича"], key_of("Петрушевича Є."))

    def test_untyped_loe_name_taken_by_osm_street(self):
        found = match("проспект Червоної Калини", "вулиця Червоної Калини")
        self.assertEqual(found["вулиця Червоної Калини"], key_of("Червоної Калини"))
        self.assertIsNone(found["проспект Червоної Калини"])


if __name__ == "__main__":
    unittest.main()
