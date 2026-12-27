import unittest

from voe_silence import GROUPS, ahead, held_groups, still_possible

DAY = "2026-12-25"
HISTORY = {DAY: {"5.1": [[f"{DAY} 00:10", [["14:00", "16:00"]]], [f"{DAY} 13:28", []]],
                 "3.1": [[f"{DAY} 00:10", [["18:00", "20:00"]]]]}}


class SilenceTest(unittest.TestCase):
    def test_cuts_ahead(self):
        self.assertEqual(ahead(HISTORY, DAY, f"{DAY} 09:00"), {"5.1", "3.1"})

    def test_cancelled_cuts_say_nothing(self):
        self.assertEqual(ahead(HISTORY, DAY, f"{DAY} 14:28"), {"3.1"})
        self.assertEqual(ahead(HISTORY, DAY, f"{DAY} 13:15"), {"3.1"})  # too close to the change

    def test_past_cuts_and_unknown_days_say_nothing(self):
        self.assertEqual(ahead(HISTORY, DAY, f"{DAY} 21:00"), set())
        self.assertEqual(ahead(HISTORY, "2026-12-26", "2026-12-26 09:00"), set())

    def test_only_trusted_days_and_known_times_count(self):
        old = {"2026-12-22": {"3.1": [["2026-12-22 00:10", [["18:00", "20:00"]]]]}}
        self.assertEqual(still_possible([("a", "2026-12-22", "2026-12-22 09:00")], old), {"a": GROUPS})
        self.assertEqual(still_possible([("a", DAY, "")], HISTORY), {"a": GROUPS})
        self.assertEqual(still_possible([("a", DAY, f"{DAY} 09:00")], HISTORY), {"a": GROUPS - {"5.1", "3.1"}})

    def test_held_answer_stays_until_its_group_is_ruled_out(self):
        self.assertEqual(held_groups({"4.2"}, GROUPS), {"4.2"})  # silent on a day without 4.2 cuts
        self.assertEqual(held_groups({"4.2"}, GROUPS - {"4.2"}), set())
        self.assertEqual(held_groups({"2.2", "5.1"}, GROUPS - {"5.1"}), {"2.2"})


if __name__ == "__main__":
    unittest.main()
