import unittest
from types import SimpleNamespace

from frankivsk.houses import house_keys, subqueues_of


def street(**houses):
    return SimpleNamespace(houses={k.strip("_"): {"subqueues": set(v)} for k, v in houses.items()})


class HousesTest(unittest.TestCase):
    def test_blocks_become_slashes(self):
        for text, key in (("18 к38", "18/38"), ("18, к.3", "18/3"), ("5, к7", "5/7"),
                          ("31в, к. 7", "31В/7"), ("22А корпус 1", "22А/1")):
            self.assertEqual(house_keys(text), [key], text)

    def test_letter_k_is_not_a_block(self):
        self.assertEqual(house_keys("12к"), ["12К"])

    def test_house_from_any_name_of_the_street(self):
        streets = [street(_1=["1.2"]), street(_1=["4.2"], _2=["4.2"])]
        self.assertEqual(subqueues_of(["1"], streets), (["1.2", "4.2"], "ok"))
        self.assertEqual(subqueues_of(["2"], streets), (["4.2"], "ok"))

    def test_reasons(self):
        self.assertEqual(subqueues_of(["1"], []), ([], "street"))
        self.assertEqual(subqueues_of([], [street()]), ([], "number"))
        self.assertEqual(subqueues_of(["1", "9"], [street(_1=["1.2"])]), ([], "house"))


if __name__ == "__main__":
    unittest.main()
