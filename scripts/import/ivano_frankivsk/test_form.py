import tempfile
import unittest
from pathlib import Path
from urllib.parse import parse_qs

from addresses.streets import key_of
from ivano_frankivsk import answers
from ivano_frankivsk.form import Blocked, Form, Missing, body_of, judge

CITY = "Івано-Франківськ"


def said(asked, queue="4", sub="2", has="yes", status=200):
    note = f"Станом на 11:06 за вказаною адресою {asked} споживач підпадає під чергу"
    return {"status": status,
            "body": {"current": {"queue": queue, "subQueue": sub, "hasQueue": has, "note": note}}}


GONE = {"status": 404, "body": {"current": {"queue": "", "subQueue": "", "note": "не знайдена"}}}


def page(note, has="yes"):
    return '{"current": {"queue": "4", "hasQueue": "%s", "note": "%s"}}' % (has, note)


class Requests(unittest.TestCase):
    def test_the_body_is_plain_ascii_and_reads_back(self):
        body = body_of("Вовчинець,Лісова,1")
        self.assertTrue(body.isascii())
        self.assertEqual(parse_qs(body, keep_blank_values=True), {
            "accountNumber": [""], "userSearchChoice": ["pob"], "address": ["Вовчинець,Лісова,1"]})

    def test_the_forms_own_answers_are_kept(self):
        self.assertEqual(judge("200", page("x"))["status"], 200)
        self.assertEqual(judge("300", page("декілька черг", "many"))["status"], 300)
        self.assertEqual(judge("404", page("адреса не знайдена"))["status"], 404)
        self.assertIsNone(judge("502", "Bad gateway"))

    def test_400_is_kept_only_as_the_forms_no_queue_answer(self):
        def body(note="Інформація про чергу не знайдена", queue="", extra="", schedule="[]"):
            return ('{"current": {"queue": "%s", "subQueue": "", "note": "%s"%s}, "schedule": %s}'
                    % (queue, note, extra, schedule))

        kept = judge("400", body())
        self.assertEqual(kept["status"], 400)
        self.assertEqual(answers.read_answer("x", kept), ("not found", None))
        for text in ("", "<html>", body(note="Bad request"), body(queue="4"),
                     body(extra=', "hasQueue": "yes"'), body(schedule="[1]")):
            with self.assertRaises(Blocked, msg=text):
                judge("400", text)

    def test_anything_like_a_refusal_stops(self):
        for status, text in (("403", ""), ("429", ""), ("200", "<div>captcha</div>"), ("200", "<html>"),
                             ("404", page("Not Found")), ("300", page("x", "yes")),
                             ("302", page("x"))):
            with self.assertRaises(Blocked, msg=(status, text)):
                judge(status, text)

    def test_offline_form_reads_the_cache_only(self):
        with tempfile.TemporaryDirectory() as folder:
            with self.assertRaises(Missing):
                Form(Path(folder)).answer("Вовчинець,Лісова,1")


class Names(unittest.TestCase):
    def shared(self, street, osm=(), listed=()):
        return answers.shares_name(key_of(street), {key_of(n) for n in (street, *osm)}, set(listed))

    def test_a_street_and_a_lane_of_one_name(self):
        self.assertTrue(self.shared("вулиця Шевченка", osm=["провулок Шевченка"]))
        self.assertTrue(self.shared("вулиця Івана Франка", osm=["провулок Франка"]))
        self.assertFalse(self.shared("вулиця Фортечна", osm=["провулок Фортечний"]))
        self.assertFalse(self.shared("вулиця Лісова", osm=["вулиця Лісова Казка"]))

    def test_a_district_code_beside_the_plain_name(self):
        self.assertTrue(self.shared("вулиця Джерельна", listed=["Джерельна", "Джерельна ОПР"]))
        self.assertFalse(self.shared("вулиця Лісова", listed=["Лісова ОПР"]))
        self.assertEqual(answers.split_code("Просвіти Мк,"), ("Просвіти", "МК"))
        self.assertEqual(answers.split_code("Героїв УПА"), ("Героїв УПА", None))

    def test_two_spellings_at_most(self):
        address = {"settlement": CITY, "osm": "вулиця Володимира Войцюка", "house": "18"}
        self.assertEqual(answers.candidates(address, [], []),
                         [f"{CITY},Володимира Войцюка,18", f"{CITY},В.Войцюка,18"])
        self.assertEqual(answers.candidates(address, ["В.Войцюка"], ["вулиця Стара"]),
                         [f"{CITY},В.Войцюка,18", f"{CITY},Володимира Войцюка,18"])


class Answers(unittest.TestCase):
    ASKS = ["Вовчинець,Лісова,1", "Вовчинець,Лісна,1"]

    def resolve(self, replies, shared=False):
        return answers.resolve({}, self.ASKS, lambda asked: replies[asked], shared)

    def test_only_one_clear_subqueue_of_the_asked_address(self):
        first, second = self.ASKS
        result = self.resolve({first: said(first)})
        self.assertEqual((result["status"], result["subqueue"], result["street"]),
                         ("accepted", "4.2", "Лісова"))
        self.assertEqual(self.resolve({first: GONE, second: said(second)})["match"], "second spelling")
        self.assertEqual(self.resolve({first: GONE, second: GONE})["status"], "not found")
        self.assertEqual(self.resolve({first: said(first, "-1", "-1", "many", 300)})["status"],
                         "several subqueues")
        self.assertEqual(self.resolve({first: said(first, "", "")})["status"], "no subqueue given")
        self.assertEqual(self.resolve({first: said(first + "0")})["status"],
                         "answer for another address")

    def test_a_shared_name_is_not_asked(self):
        self.assertEqual(self.resolve({}, shared=True)["status"], answers.NAMESAKES)


if __name__ == "__main__":
    unittest.main()
