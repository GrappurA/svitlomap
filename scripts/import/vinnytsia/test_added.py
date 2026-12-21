import sqlite3
import unittest

from vinnytsia.added import added_sql, seed_rows
from vinnytsia.seed import seed_sql, street_entry

FIRST, SECOND = street_entry(300000001, "Соборна вулиця"), street_entry(300000002, "Дачна вулиця")
OLD = seed_sql([FIRST], {(300000001, "1"): (("1.1",), (49.2, 28.4))})


class AddedTest(unittest.TestCase):
    def test_only_new_rows_and_the_result_equals_the_new_seed(self):
        new = seed_sql([SECOND, FIRST], {(300000001, "1"): (("1.1",), (49.2, 28.4)),
                                         (300000001, "3"): (("2.2", "5.1"), (49.3, 28.4)),
                                         (300000002, "4"): (("6.1",), None)})
        sql, counts = added_sql(OLD, new)
        self.assertEqual(counts, {"streets": 1, "houses": 3})
        self.assertNotIn("DELETE", sql)
        self.assertEqual(seed_rows(OLD + sql), seed_rows(new))

    def test_a_changed_loaded_row_stops(self):
        with self.assertRaises(ValueError):
            added_sql(OLD, seed_sql([FIRST], {(300000001, "1"): (("1.2",), (49.2, 28.4))}))

    def test_nothing_new(self):
        sql, counts = added_sql(OLD, OLD)
        self.assertEqual(counts, {"streets": 0, "houses": 0})
        sqlite3.connect(":memory:").executescript(sql)


if __name__ == "__main__":
    unittest.main()
