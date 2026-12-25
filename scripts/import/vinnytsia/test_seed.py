import sqlite3
import unittest

from vinnytsia.seed import assign_ids, display_name, search_file, seed_sql, street_entry


class SeedTest(unittest.TestCase):
    def test_display_names(self):
        self.assertEqual(display_name("вулиця Петра Запорожця"), "Петра Запорожця")
        self.assertEqual(display_name("1-й провулок Стеценка"), "Стеценка пров. 1-й")
        self.assertEqual(display_name("Хмельницьке шосе"), "Хмельницьке шосе")
        self.assertEqual(display_name("Садова вулиця", "Стрижавка"), "Садова (Стрижавка)")

    def test_a_lane_named_after_a_highway_stays_a_lane(self):
        self.assertEqual(street_entry(300000006, "2-й провулок Гніванське Шосе"),
                         {"id": 300000006, "name": "Гніванське шосе пров. 2-й", "type": "провулок",
                          "search": "2-й гніванське шосе"})

    def test_ids_stable_unique_and_above_lviv(self):
        names = [f"vinnytsia|вулиця|street {i}" for i in range(2000)]
        first, again = assign_ids(names), assign_ids(reversed(names))
        self.assertEqual(first, again)
        self.assertEqual(len(set(first.values())), len(names))
        self.assertTrue(all(300_000_001 <= v <= 399_999_999 for v in first.values()))

    def test_entry_search_words(self):
        entry = street_entry(300000005, "вулиця Садова", "Стрижавка")
        self.assertEqual(entry, {"id": 300000005, "name": "Садова (Стрижавка)", "type": "вулиця",
                                 "search": "садова стрижавка"})
        self.assertEqual([e["name"] for e in search_file([street_entry(2, "Єдності вулиця"),
                                                          street_entry(1, "Дачна вулиця")])],
                         ["Дачна", "Єдності"])

    def test_seed_replaces_only_vinnytsia(self):
        db = sqlite3.connect(":memory:")
        db.executescript(
            "CREATE TABLE streets (id INTEGER PRIMARY KEY, name, type, search,"
            " city TEXT NOT NULL DEFAULT 'lviv');"
            "CREATE TABLE houses (street_id, house, house_key, subqueue, lat, lon,"
            " city TEXT NOT NULL DEFAULT 'lviv', PRIMARY KEY (street_id, house_key, subqueue));"
            "INSERT INTO streets (id, name, type, search) VALUES (7, 'Львівська', 'вулиця', 'л');"
            "INSERT INTO houses (street_id, house, house_key, subqueue) VALUES (7, '1', '1', '1.1');")
        entries = [street_entry(300000001, "Соборна вулиця")]
        houses = {(300000001, "15А"): (("1.1", "2.1"), (49.2, 28.4)),
                  (300000001, "3"): (("1.1",), None)}
        sql = seed_sql(entries, houses)
        self.assertTrue(sql.splitlines()[1].startswith("DELETE FROM houses WHERE city = 'vinnytsia'"))
        db.executescript(sql)
        db.executescript(sql)
        rows = db.execute("SELECT street_id, house, house_key, subqueue, lat, city FROM houses "
                          "ORDER BY street_id, house_key, subqueue").fetchall()
        self.assertEqual(rows, [(7, "1", "1", "1.1", None, "lviv"),
                                (300000001, "15-А", "15А", "1.1", 49.2, "vinnytsia"),
                                (300000001, "15-А", "15А", "2.1", 49.2, "vinnytsia"),
                                (300000001, "3", "3", "1.1", None, "vinnytsia")])
        self.assertEqual(db.execute("SELECT count(*) FROM streets").fetchone()[0], 2)


if __name__ == "__main__":
    unittest.main()
