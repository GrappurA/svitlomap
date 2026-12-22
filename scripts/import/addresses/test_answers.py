import unittest

from addresses.answers import check_answers, site_houses

NAMES = {"1": "Хмельницького Б.", "2": "Цегельського Л."}
HOUSES = {
    "1": site_houses([{"buildingName": "27-А", "chergGpv": "3.1"},
                      {"buildingName": "35", "chergGpv": "4.1"},
                      {"buildingName": "6", "chergGpv": "4.1"},
                      {"buildingName": "6", "chergGpv": "Не входить"}]),
    "2": site_houses([{"buildingName": "11", "chergGpv": "5.1"}]),
}


def listed(street, house, note=""):
    return {"місто": "Львів", "вулиця на сайті": street, "будинок": house, "увага": note,
            "вулиця на мапі": "вулиця Б. Хмельницького", "id будівель": "7 8"}


def check(street, house, street_id, subqueue, note=""):
    row = {"city": "Львів", "street": street, "house": house, "street_id": street_id,
           "subqueue": subqueue}
    return check_answers([row], [listed(street, house, note)], NAMES, HOUSES)


class AnswersTest(unittest.TestCase):
    def refused(self, *args):
        accepted, refused = check(*args)
        self.assertEqual(accepted, [])
        return next(iter(refused.values()))

    def test_exact_answer_is_accepted_with_its_ids(self):
        (answer,), refused = check("Хмельницького Б.", "27а", "1", "3.1")
        self.assertEqual((answer.subqueue, answer.ids, refused), ("3.1", [7, 8], {}))
        self.assertEqual(answer.street, "вулиця Б. Хмельницького")

    def test_answer_of_another_street_is_refused(self):
        self.assertEqual(self.refused("Лісна", "11", "2", "5.1"), "answer of another street")

    def test_part_of_a_house_number_is_refused(self):
        self.assertEqual(self.refused("Хмельницького Б.", "35/2", "1", "4.1"),
                         "house not on LOE's site")

    def test_partly_outside_the_schedule_is_refused(self):
        self.assertEqual(self.refused("Хмельницького Б.", "6", "1", "4.1"),
                         "LOE's site says otherwise")

    def test_not_a_subqueue_is_refused(self):
        self.assertEqual(self.refused("Хмельницького Б.", "6", "1", "Не входить"),
                         "not one підчерга")

    def test_far_apart_buildings_are_refused(self):
        self.assertEqual(self.refused("Хмельницького Б.", "27а", "1", "3.1",
                                      "будівлі далеко одна від одної"), "buildings far apart")


if __name__ == "__main__":
    unittest.main()
