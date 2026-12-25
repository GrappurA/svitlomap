import unittest

from addresses.streets import key_of
from vinnytsia.name_pairs import NOT_PAIRS, PAIRS


class NamePairsTest(unittest.TestCase):
    def test_type_and_number_agree(self):
        for asked, given in PAIRS:
            one, two = key_of(asked), key_of(given)
            self.assertEqual(one[0], two[0], asked)
            digits = [sorted(w for w in name.split() if w[0].isdigit()) for name in (asked, given)]
            self.assertEqual(*digits, asked)

    def test_one_to_one(self):
        self.assertEqual(len({a for a, _ in PAIRS}), len(PAIRS))
        self.assertEqual(len({g for _, g in PAIRS}), len(PAIRS))

    def test_doubtful_pairs_stay_out(self):
        self.assertFalse(PAIRS & NOT_PAIRS)
        self.assertFalse({a for a, _ in PAIRS} & {a for a, _ in NOT_PAIRS})


if __name__ == "__main__":
    unittest.main()
