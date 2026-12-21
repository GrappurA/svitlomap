import unittest

from citylist.houses import building_keys, parse_houses


class Houses(unittest.TestCase):
    def test_printed_forms(self):
        found = parse_houses('1, 15 а, 1/а, 11-Е, 168"А", 87A, 3/2, БН, б/н, 42 б').exact
        self.assertEqual(found, {"1", "15А", "1А", "11Е", "168А", "87А", "3/2", "42Б"})

    def test_parts_of_a_building_are_not_the_building(self):
        self.assertEqual(parse_houses("2/гараж, 12/прим. 1, 27діл, поруч №17, 120/гараж №1").exact,
                         set())

    def test_range_gives_its_ends_only(self):
        houses = parse_houses("147а-149а, 14-16")
        self.assertEqual(houses.exact, {"147А", "149А", "14", "16"})
        self.assertFalse(houses.has("15"))

    def test_bare_letters_follow_their_number(self):
        self.assertEqual(parse_houses("23-х,ц,ч, 25").exact, {"23Х", "23Ц", "23Ч", "25"})
        self.assertEqual(parse_houses("5, Б").exact, {"5"})

    def test_corpus_is_the_slash_form(self):
        listed = {"18", "18/1", "18/2"}
        self.assertEqual(building_keys("18 к1", listed), ["18/1"])
        self.assertEqual(building_keys("18, к.2", listed), ["18/2"])
        self.assertEqual(building_keys("175-А, к1", {"175А/1"}), ["175А/1"])

    def test_unlisted_corpus_of_a_split_house_stays_unlisted(self):
        self.assertEqual(building_keys("18 к9", {"18", "18/1"}), ["18/9"])
        self.assertEqual(building_keys("18 к9", {"18"}), ["18"])

    def test_letter_k_is_not_a_corpus(self):
        self.assertEqual(building_keys("18К", set()), ["18К"])


if __name__ == "__main__":
    unittest.main()
