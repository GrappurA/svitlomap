import unittest

from addresses.streets import key_of
from citylist.colour import colour
from citylist.plans import street_plans
from poltava import overlay
from poltava.answers import ACCEPTED, read_answer, resolve
from poltava.form_match import find_street, house_of_name, osm_keys_of, street_index
from poltava.grey import grey_addresses
from poltava.rows import Row

PLACE = "Полтава"


def index(*names):
    return street_index([{"instance_id": n, "instance_name": name} for n, name in enumerate(names, 1)])


def answer(group="", number="", message="", gav=""):
    return [{"gp_qnum_1": group, "gp_qnum_2": number, "fn_accident_message": message,
             "gav_message": gav}]


SEVERAL = answer(message="зареєстровано декілька підключень електропостачання")


def keys(*names):
    return [list(key_of(n)) for n in names]


def address(street="вулиця Садова", house="5", rivals=()):
    return {"settlement": PLACE, "street": keys(street)[0], "house": house, "osm": street,
            "tiers": [keys(street), [], []], "rivals": keys(*rivals), "buildings": [1]}


def square(number):
    lon = 34.5 + number / 1000
    return [(lon, 49.5), (lon + 0.0001, 49.5), (lon + 0.0001, 49.5001), (lon, 49.5001), (lon, 49.5)]


def outline(number, street, house):
    ring = square(number)
    element = {"type": "way", "id": number, "geometry": [{"lon": x, "lat": y} for x, y in ring]}
    return element, ring, PLACE, [(street, house)]


class Houses(unittest.TestCase):
    def test_a_corpus_is_its_own_house(self):
        self.assertEqual(osm_keys_of("18 к1"), ["18/1"])
        self.assertEqual(house_of_name("18/1"), "18/1")
        self.assertNotEqual(house_of_name("18"), "18/1")

    def test_spaces_and_case_do_not_matter_garages_are_not_houses(self):
        self.assertEqual(house_of_name("113 а"), house_of_name("113А"))
        self.assertIsNone(house_of_name("102G"))


class Streets(unittest.TestCase):
    def find(self, names, osm, rivals=()):
        return find_street(index(*names), [keys(osm)], keys(*rivals))

    def test_the_same_name_written_otherwise(self):
        self.assertEqual(self.find(["вул. Мясоєдова"], "вулиця Мʼясоєдова"),
                         ((1, "вулиця Мясоєдова"), "same name"))
        self.assertEqual(self.find(["вул. Героїв-чорнобильців "], "вулиця Героїв Чорнобильців")[1],
                         "same name")

    def test_an_initial_for_one_street_only(self):
        self.assertEqual(self.find(["вул. П.Мирного"], "вулиця Панаса Мирного")[1], "initial")
        self.assertEqual(self.find(["вул. П.Мирного"], "вулиця Панаса Мирного",
                                   ["вулиця Петра Мирного"]), (None, "street not in form"))

    def test_a_surname_alone_another_type_and_two_streets_are_refused(self):
        self.assertIsNone(self.find(["вул. Гребінки"], "вулиця Євгена Гребінки")[0])
        self.assertIsNone(self.find(["пров. Садовий"], "вулиця Садовий")[0])
        self.assertEqual(self.find(["вул. Садова", "вул. Садова "], "вулиця Садова"),
                         (None, "several form streets"))


class Answers(unittest.TestCase):
    def test_reading(self):
        self.assertEqual(read_answer(answer("3", "1")), ("q", "3.1"))
        self.assertEqual(read_answer(answer("3", "1", gav="Залучено до АЧР, ГПВ (черга 3-1).")),
                         ("q", "3.1"))
        self.assertEqual(read_answer(answer("3", "1", gav="ГПВ (черга 5-1)")), ("contradiction", None))
        self.assertEqual(read_answer(answer(gav="Залучено до АЧР.")), ("empty", None))
        self.assertEqual(read_answer(SEVERAL), ("several", None))
        self.assertEqual(read_answer([]), ("empty", None))

    def resolve(self, houses):
        """houses: {form house name: raw answer}."""
        return resolve(address(), index("вул. Садова"),
                       lambda street: [{"instance_name": n} for n in houses],
                       lambda street, name: houses[name])

    def test_only_one_clear_subqueue_is_accepted(self):
        self.assertEqual(self.resolve({"5": answer("1", "2"), "6": answer("3", "1")})["subqueue"], "1.2")
        self.assertEqual(self.resolve({"6": answer("1", "2")})["status"], "house not in form")
        self.assertEqual(self.resolve({"5": answer()})["status"], "no subqueue given")
        self.assertEqual(self.resolve({"5 ": answer("1", "1"), "5": answer("1", "2")})["status"],
                         "spellings disagree")
        self.assertEqual(self.resolve({"5": answer("1", "1"), "5 ": SEVERAL})["status"],
                         "several connections")


class Merge(unittest.TestCase):
    def test_an_answer_colours_its_house_only(self):
        items = [outline(1, "вулиця Садова", "1"), outline(2, "вулиця Садова", "5"),
                 outline(3, "вулиця Садова", "7"), outline(4, "вулиця Нова", "2")]
        osm = {key_of("вулиця Садова"): None, key_of("вулиця Нова"): None}
        plans = {PLACE: street_plans([Row(PLACE, "вулиця Садова", "1", "1.1")], osm)[0]}
        addresses = grey_addresses(items, plans, {})
        self.assertEqual([(a["osm"], a["house"]) for a in addresses],
                         [("вулиця Нова", "2"), ("вулиця Садова", "5"), ("вулиця Садова", "7")])
        said = {"2": "5.1", "5": "3.2"}
        results = [{"status": ACCEPTED, "subqueue": said[a["house"]], "street": a["osm"]}
                   if a["house"] in said else {"status": "several connections", "subqueue": None}
                   for a in addresses]
        features, points, cov = colour(items, plans)
        overlay.apply(items, features, addresses, results, cov, plans, points)
        self.assertEqual([f["properties"].get("q") for f in features],
                         [["1.1"], ["3.2"], None, ["5.1"]])
        self.assertEqual((cov.total.one, cov.total.no_house, cov.total.no_street, cov.coloured),
                         (3, 1, 0, 3))
        new = plans[PLACE][key_of("вулиця Нова")]
        self.assertEqual(new.houses(), {"2": ["5.1"]})
        self.assertEqual(plans[PLACE][key_of("вулиця Садова")].houses(), {"1": ["1.1"], "5": ["3.2"]})
        self.assertIn((PLACE, new.key, "2"), points)


if __name__ == "__main__":
    unittest.main()
