import json
import unittest
from pathlib import Path

from common.address_key import house_key, street_key

CASES = json.loads(
    (Path(__file__).resolve().parents[3] / "packages/shared/address-key-cases.json")
    .read_text(encoding="utf-8")
)


class AddressKeyTest(unittest.TestCase):
    def test_streets(self):
        for name, kind, words in CASES["streets"]:
            self.assertEqual(street_key(name), (kind, words), name)

    def test_houses(self):
        for house, key in CASES["houses"]:
            self.assertEqual(house_key(house), key, house)


if __name__ == "__main__":
    unittest.main()
