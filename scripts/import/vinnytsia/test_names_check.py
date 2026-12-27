import unittest

from vinnytsia.names_check import PAIRS, check, read_names


def row(street, house, queue="2.2"):
    return {"city": "Вінниця", "street": street, "house": house, "queue": queue}


def names(street, house, given_street, given_house, town="м.Вінниця (Вінницька Область)", error=""):
    return {"city": "Вінниця", "street": street, "house": house, "city_label": town,
            "street_label": given_street, "house_label": given_house, "error": error}


def reason(street, house, given_street, given_house, pairs=frozenset(), **more):
    known = read_names([names(street, house, given_street, given_house, **more)])
    passed, refused = check([row(street, house)], known, pairs)
    return refused[0].reason if refused else None


class CheckTest(unittest.TestCase):
    def test_same_address_written_another_way_passes(self):
        self.assertIsNone(reason("Лугова вулиця", "9-а", "вулиця Лугова", "9А"))
        self.assertIsNone(reason("1-й Скіфський провулок", "4/2", "провулок 1-й Скіфський", "4/2"))

    def test_another_street_is_refused(self):
        for asked, given in (("2-й провулок Гонти", "1-й провулок Гонти"),
                             ("2-й провулок Гонти", "вулиця Гонти"),
                             ("провулок Гонти", "вулиця Гонти"),
                             ("вулиця Марії Примаченко", "вулиця Марії Гавриш"),
                             ("вулиця Ярослава Мудрого", "вулиця Я. Мудрого")):
            self.assertEqual(reason(asked, "1", given, "1"), "street", asked)

    def test_another_house_is_refused(self):
        for asked, given in (("2", "20"), ("9-А", "9"), ("35", "35А"), ("152", "152/1"),
                             ("44/1", "44А"), ("54В", "54А")):
            self.assertEqual(reason("вулиця Гонти", asked, "вулиця Гонти", given), "house", asked)

    def test_a_house_number_we_cannot_read_never_passes(self):
        self.assertEqual(reason("вулиця Гонти", "б/н", "вулиця Гонти", "б/н"), "house")

    def test_another_town_is_refused(self):
        self.assertEqual(reason("вулиця Гонти", "1", "вулиця Гонти", "1", town="с.Вінниця"), "town")

    def test_a_listed_pair_passes_only_when_given(self):
        asked, given = "вулиця Дмитра Михайловського", "вулиця Михайловського"
        self.assertIn((asked, given), PAIRS)
        self.assertEqual(reason(asked, "1", given, "1"), "street")
        self.assertIsNone(reason(asked, "1", given, "1", PAIRS))
        self.assertEqual(reason(asked, "1", given, "10", PAIRS), "house")

    def test_failed_or_missing_lookup_is_not_checked(self):
        known = read_names([names("вулиця Гонти", "1", "", "", error="timeout")])
        _, refused = check([row("вулиця Гонти", "1"), row("вулиця Гонти", "2")], known)
        self.assertEqual([r.reason for r in refused], ["not checked"] * 2)

    def test_rows_without_a_subqueue_are_skipped(self):
        self.assertEqual(check([row("вулиця Гонти", "1", "")], {}), ([], []))

    def test_retry_after_a_failure_counts_two_names_stop(self):
        good = names("вулиця Гонти", "1", "вулиця Гонти", "1")
        bad = names("вулиця Гонти", "1", "", "", error="timeout")
        self.assertEqual(len(read_names([bad, good, good])), 1)
        with self.assertRaises(ValueError):
            read_names([good, names("вулиця Гонти", "1", "вулиця Гонти", "10")])


if __name__ == "__main__":
    unittest.main()
