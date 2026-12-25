import unittest

from vinnytsia.rounds import join


def row(house, queue, street="вулиця Гонти", status="outage"):
    return {"city": "Вінниця", "street": street, "house": house, "queue": queue, "status": status}


def result(*rounds):
    joined = join(*rounds)
    return ({a[2]: r["queue"] for a, r in joined.kept.items()},
            {a[2]: reason for a, (_, reason) in joined.held.items()})


class JoinTest(unittest.TestCase):
    def test_the_latest_round_wins(self):
        self.assertEqual(result([], [row("1", "2.2")], [row("1", "2.1")], [row("1", "3.2")]), ({"1": "3.2"}, {}))

    def test_round_1_groups_that_moved_are_held(self):
        kept, held = result([], [row("1", "5.1"), row("2", "4.2"), row("3", "3.1,5.1"), row("4", "2.2")], [])
        self.assertEqual((kept, set(held)), ({"4": "2.2"}, {"1", "2", "3"}))

    def test_a_later_round_frees_a_held_answer(self):
        self.assertEqual(result([], [row("1", "5.1")], [], [row("1", "5.1")]), ({"1": "5.1"}, {}))

    def test_emergency_answers_are_held(self):
        self.assertEqual(result([], [row("1", "2.2", status="emergency_outage")], [])[1],
                         {"1": "emergency outage"})

    def test_a_disputed_street_holds_round_1_only(self):
        kept, held = result([], [row("1", "6.1")], [row("2", "4.1")])
        self.assertEqual((kept, held), ({"2": "4.1"}, {"1": "rounds disagree on the street"}))
        self.assertEqual(result([], [row("1", "6.1")], [row("2", "6.1")])[1], {})

    def test_a_live_answer_keeps_its_two_subqueues_but_follows_the_same_rules(self):
        first = [row("1", "2.2"), row("2", "5.1")]
        kept, held = result([row("1", "2.2;3.2"), row("2", "5.1")], first, [])
        self.assertEqual((kept, held), ({"1": "2.2;3.2"}, {"2": "5.1 or 4.2"}))

    def test_a_group_one_house_lost_is_held_for_the_rest_of_the_street(self):
        # house 3 keeps the street from being disputed, as on Варшавська
        first = [row("1", "6.1"), row("2", "6.1"), row("3", "1.1,6.1"), row("4", "1.1"), row("5", "6.1", "вулиця Інша")]
        kept, held = result([], first, [row("1", "1.1")])
        self.assertEqual(kept, {"1": "1.1", "4": "1.1", "5": "6.1"})
        self.assertEqual(held, dict.fromkeys(("2", "3"), "another house of the street lost this group"))


if __name__ == "__main__":
    unittest.main()
