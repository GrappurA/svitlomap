import unittest

from addresses.houses import display_of, key_of, osm_house_keys, parse_house_list


def keys(text):
    return [key for _, key in parse_house_list(text)[0]]


class ParseHouseListTest(unittest.TestCase):
    def test_plain_list(self):
        self.assertEqual(keys("10, 12, 2-А, 15/2"), ["10", "12", "2А", "15/2"])

    def test_leading_comma_and_spaced_letter(self):
        self.assertEqual(keys(", 1, 22 - А, 76- А"), ["1", "22А", "76А"])

    def test_letters_joined_to_one_number(self):
        self.assertEqual(keys("9Б,В, 7Н,М"), ["9Б", "9В", "7Н", "7М"])
        self.assertEqual(keys("111,А"), ["111", "111А"])
        self.assertEqual(keys("16Б.В, 12-Б.В"), ["16Б", "16В", "12Б", "12В"])

    def test_numbers_joined_without_space(self):
        self.assertEqual(keys("28,28А, 22,24"), ["28", "28А", "22", "24"])

    def test_range_keeps_only_its_ends(self):
        self.assertEqual(keys("45-47, 21-21А, 26-А-28"), ["45", "47", "21", "21А", "26А", "28"])

    def test_backward_dash_is_skipped(self):
        houses, skipped = parse_house_list("355-3, 16-3, 5")
        self.assertEqual([k for _, k in houses], ["5"])
        self.assertEqual(skipped, ["355-3", "16-3"])

    def test_non_houses_are_skipped(self):
        houses, skipped = parse_house_list("б/н, діл.21, дача, к.н.0262, 0038, ДК, 18ЛТЕ, А, 7")
        self.assertEqual([k for _, k in houses], ["7"])
        self.assertEqual(len(skipped), 8)

    def test_latin_lookalike_letter(self):
        self.assertEqual(keys("18-A"), ["18А"])

    def test_display_round_trips(self):
        for key in ("39Б", "15/2", "14Б2", "1А/1", "7"):
            self.assertEqual(key_of(display_of(key)), key)


class OsmHouseKeysTest(unittest.TestCase):
    def test_simple(self):
        self.assertEqual(osm_house_keys("11-А"), ["11А"])
        self.assertEqual(osm_house_keys("2/4"), ["2/4"])

    def test_several_numbers(self):
        self.assertEqual(osm_house_keys("53;55"), ["53", "55"])
        self.assertEqual(osm_house_keys("29, 29а"), ["29", "29А"])

    def test_range(self):
        self.assertEqual(osm_house_keys("16-18"), ["16", "18"])

    def test_unreadable(self):
        for text in ("45-А к9", "40, к. 4", "Дитячий будиночок", "355-3", "239/1-4", "2 кв1"):
            self.assertEqual(osm_house_keys(text), [], text)


if __name__ == "__main__":
    unittest.main()
