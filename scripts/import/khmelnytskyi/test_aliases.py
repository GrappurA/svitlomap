import unittest

from addresses.streets import key_of
from khmelnytskyi.aliases import ALIASES
from khmelnytskyi.config import SETTLEMENTS
from khmelnytskyi.names import street_name


class AliasesTest(unittest.TestCase):
    def test_settlements_are_the_import_s(self):
        self.assertLessEqual({place for place, _ in ALIASES}, set(SETTLEMENTS))

    def test_listed_names_are_written_as_names_py_writes_them(self):
        for listed in ALIASES.values():
            self.assertEqual([street_name(n) for n in listed], listed)

    def test_no_two_entries_for_one_street(self):
        keys = [(place, key_of(osm)) for place, osm in ALIASES]
        self.assertEqual(len(keys), len(set(keys)))


if __name__ == "__main__":
    unittest.main()
